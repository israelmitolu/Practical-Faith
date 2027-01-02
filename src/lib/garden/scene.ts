import { prefersReducedMotion } from "@/lib/motion";
import {
  drawButterfly,
  drawFireflies,
  drawGrass,
  drawPlant,
  drawRainbow,
  drawSky,
  drawSnail,
  drawSnore,
  drawTumbleweed,
  grassOf,
  mix,
  perchOf,
  readPalette,
  type Palette,
} from "./draw";
import { arrange, drynessOf, roomFor, SNAIL, TUMBLEWEED, type Growth, type Plot } from "./plants";
import { skyAt } from "./sky";

/*
 * Runs the garden: the can follows a finger, water falls, and whatever it lands on
 * grows. It draws only while something is moving and the garden is on screen.
 */

interface Plant {
  plot: Plot;
  x: number;
  /** Where it has got to, and where it is drawn while it catches up. */
  grown: number;
  shown: number;
  speed: number;
  up: number;
  upSpeed: number;
  lean: number;
  leanSpeed: number;
  cheer: number;
  /** How far its head has dropped, asleep. */
  nod: number;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it landed, or null while it falls. */
  landed: number | null;
}

interface Options {
  box: HTMLElement;
  canvas: HTMLCanvasElement;
  can: HTMLElement;
  growth: Growth;
  days: string[];
  /** How many days it's been without water. */
  without: number;
  /** Something bloomed, or the can was put down. Gets everything that has grown. */
  onWatered: (growth: Growth) => void;
  onBloom: (inBloom: boolean) => void;
  /** The ground's own colour as it dries, for what's under the garden. Null when it isn't dry. */
  onEarth: (colour: string | null) => void;
}

/** The ground goes on below, under the small print. */
const GROUND = 5;
const DROPS_A_SECOND = 46;
/** How far to either side of a drop a plant can drink. */
const REACH = 32;
/** Seconds under the can, from sprout to bloom. */
const TO_BLOOM = 0.85;
const GRAVITY = 900;
/** It sways for this long after being touched, then rests. */
const AWAKE = 7000;
const POUR = -50;
/** The ground holds water in patches this wide. */
const PATCH = 14;
/** How far a flower's head drops in its sleep. */
const NOD = 0.34;
/** Seconds a rainbow stays. */
const RAINBOW = 6.5;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const createGarden = ({
  box,
  canvas,
  can,
  growth,
  days,
  without,
  onWatered,
  onBloom,
  onEarth,
}: Options) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const still = prefersReducedMotion();

  let width = 0;
  let height = 0;
  let canWidth = 0;
  /** The ground goes on past the plants and the can, by this much on each side. */
  let edge = 0;
  let canHeight = 0;
  let palette: Palette = readPalette();
  let grass: ReturnType<typeof grassOf> | null = null;
  /** The same grass dried out, for when there's any to draw. */
  let straw: ReturnType<typeof grassOf> | null = null;
  /** How dry each patch of ground is, and where it's heading. Water takes it to 0. */
  let patches: { dry: number; to: number }[] = [];
  let sky = skyAt();
  let skyRead = 0;
  /** Where a hand last went through the grass, and how hard. Dies away. */
  const stir = { x: 0, force: 0 };
  let plants: Plant[] = [];
  let drops: Drop[] = [];
  let inBloom = false;

  let frame = 0;
  let last = 0;
  let clock = 0;
  let awakeUntil = 0;
  let onScreen = false;

  // The can, from where it stands. Its tilt is in degrees.
  const at = { x: 0, y: 0, tilt: 0, vx: 0, vy: 0, vt: 0 };
  let held: { x: number; y: number } | null = null;
  let auto: { time: number; length: number; from: number; to: number } | null = null;
  let toPour = 0;
  /** The can has been everywhere, so nothing may be left thirsty. */
  let finishing = false;
  let unsaved = false;

  const butterfly = { x: 0, y: 0, vx: 0, vy: 0, on: -1, until: 0, here: false };
  const snail = { x: 0, way: 1, here: false, leaving: false };
  const weed = { x: 0, y: 0, vy: 0, turn: 0, rolling: false, next: 0 };
  let rainbow = 0;

  const ground = () => height - GROUND;
  const dense = () => Math.min(2, devicePixelRatio || 1);

  /** Where the water comes out, given where the can is. Matches the drawing. */
  const spout = () => {
    const size = canWidth / 104;
    const angle = (at.tilt * Math.PI) / 180;
    const [dx, dy] = [-44 * size, -32 * size];
    return {
      x: can.offsetLeft + at.x + 63 * size + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: can.offsetTop + at.y + 54 * size + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
  };

  const dryAt = (x: number) =>
    patches[clamp(Math.floor(x / PATCH), 0, patches.length - 1)]?.dry ?? 0;
  const asleep = (plant: Plant) => sky.phase === "night" && plant.shown > 0.9 && dryAt(plant.x) < 0.1;

  /** Dries it out as far as it should be after this many days. */
  const dryOut = () => {
    const dry = drynessOf(without);
    patches = Array.from({ length: Math.ceil(width / PATCH) + 1 }, (_, i) => ({
      dry,
      // Not all at once: some patches are a day or so ahead of others.
      to: dry,
      ...(dry > 0 && dry < 1 ? patchy(i, dry) : {}),
    }));
    straw = dry ? grassOf(palette, dense(), true) : null;
    snail.here = without >= SNAIL;
    snail.leaving = false;
    snail.x = edge + (width - edge * 2) * 0.42;
    weed.rolling = false;
    weed.next = clock + 1.4;
    tellEarth();
  };
  const patchy = (i: number, dry: number) => {
    const here = clamp(dry + Math.sin(i * 0.9) * 0.1 + Math.sin(i * 0.37 + 1) * 0.1, 0, 1);
    return { dry: here, to: here };
  };
  const soak = (x = -1, amount = 1) => {
    patches.forEach((patch, i) => {
      if (x < 0 || Math.abs((i + 0.5) * PATCH - x) < REACH + 6) patch.to = Math.max(0, patch.to - amount);
    });
  };
  /** The earth as a whole, which the small print below shares. */
  const earthDry = () =>
    patches.length ? patches.reduce((sum, { dry }) => sum + dry, 0) / patches.length : 0;
  const tellEarth = () => {
    const dry = patches.length ? patches.reduce((sum, { to }) => sum + to, 0) / patches.length : 0;
    onEarth(dry > 0.01 ? mix(palette.ground, palette.dryGround, dry) : null);
  };
  const readSky = () => {
    if (performance.now() - skyRead < 30_000) return;
    skyRead = performance.now();
    sky = skyAt();
  };

  const pose = (plant: Plant, air = 0) => ({
    x: plant.x,
    ground: ground(),
    grown: plant.shown,
    up: plant.up,
    cheer: plant.cheer,
    dry: dryAt(plant.x) * clamp(plant.shown * 2.5, 0, 1),
    nod: clamp(plant.nod + dryAt(plant.x) * clamp(plant.shown * 2, 0, 1), 0, 1),
    lean:
      plant.lean +
      Math.sin(clock * 1.3 + plant.x * 0.013) * 3.2 * air * clamp(plant.shown + 0.2, 0, 1),
  });

  /** Puts the ground where it's heading at once, for anyone who'd rather nothing moved. */
  const settle = () => {
    for (const patch of patches) patch.dry = patch.to;
    if (snail.leaving) snail.here = false;
  };

  const checkBloom = () => {
    const now = plants.length > 0 && plants.every((p) => p.grown >= 1);
    if (now === inBloom) return;
    inBloom = now;
    if (now) {
      soak();
      tellEarth();
      // Only for a garden that was in real need of it, and not one that was fine when it opened.
      if (without >= SNAIL && !still) rainbow = RAINBOW;
      without = 0;
      snail.leaving = true;
      if (still) settle();
    }
    onBloom(now);
  };

  /** Plants whatever belongs here, and keeps what is already standing. */
  const plant = () => {
    const row = width - edge * 2 - canWidth;
    const room = roomFor(row);
    const spacing = (row - 8) / room;
    const standing = new Map(plants.map((p) => [p.plot.key, p]));
    const first = plants.length === 0;
    plants = arrange(days, room).map((plot, i) => {
      const x = edge + (i + 0.5) * spacing + ((plot.seed % 11) / 11 - 0.5) * spacing * 0.36;
      const before = standing.get(plot.key);
      if (before) return { ...before, plot, x };
      const grown = growth[plot.key] ?? 0;
      // Ones planted while we watch come up out of the ground.
      const up = first || still ? 1 : 0;
      return {
        plot, x, grown, up,
        shown: grown, speed: 0, upSpeed: 0, lean: 0, leanSpeed: 0, cheer: 0,
        nod: sky.phase === "night" && grown >= 1 ? NOD : 0,
      };
    });
    butterfly.on = -1;
    checkBloom();
  };

  const water = (x: number, amount: number) => {
    soak(x, amount * 1.5);
    if (still) settle();
    for (const p of plants) {
      const away = Math.abs(p.x - x);
      if (away > REACH) continue;
      p.leanSpeed += (p.x - x) * 0.14 + (Math.random() - 0.5) * 9;
      if (p.grown >= 1) continue;
      unsaved = true;
      p.grown = Math.min(1, p.grown + amount);
      // Near enough: nobody should have to chase the last drop.
      if (p.grown > 0.97) p.grown = 1;
      growth[p.plot.key] = p.grown;
      if (still) p.shown = p.grown;
      if (p.grown === 1) {
        if (!still) p.cheer = 1;
        save();
        checkBloom();
      }
    }
  };

  const pour = (dt: number) => {
    const from = spout();
    // Going over by itself, it has one pass to give each plant all it needs.
    const seconds = auto
      ? ((2 * REACH) / (Math.abs(auto.to - auto.from) / auto.length)) * 0.62
      : TO_BLOOM;
    toPour += dt * DROPS_A_SECOND;
    while (toPour >= 1) {
      toPour -= 1;
      const amount = 1 / (DROPS_A_SECOND * Math.min(seconds, TO_BLOOM));
      if (still) {
        water(from.x, amount);
        continue;
      }
      const across = (Math.random() - 0.5) * 17;
      drops.push({
        x: from.x + across * 0.62,
        y: from.y - across * 0.5 + 3,
        vx: -34 + across * 2.6 + at.vx * 0.25,
        vy: 46 + Math.random() * 40,
        landed: null,
      });
      pending.push(amount);
    }
  };
  /** What each falling drop is worth, in the order they were let go. */
  const pending: number[] = [];

  const moveCan = (dt: number) => {
    let to = { x: 0, y: 0, tilt: 0 };
    let pouring = false;
    if (held) {
      to = { ...held, tilt: POUR };
      pouring = at.tilt < POUR * 0.7;
    } else if (auto) {
      auto.time += dt;
      const lift = -clamp(height - canHeight - GROUND - 34, 30, 120);
      const t = (auto.time - 0.45) / auto.length;
      to = { x: auto.from + (auto.to - auto.from) * clamp(t, 0, 1), y: lift, tilt: POUR };
      pouring = t > 0 && t < 1;
      if (t >= 1) {
        auto = null;
        finishing = true;
      }
    }
    if (still) {
      Object.assign(at, to);
    } else {
      const pull = held ? 420 : auto ? 260 : 90;
      const drag = held ? 34 : auto ? 30 : 15;
      at.vx += ((to.x - at.x) * pull - at.vx * drag) * dt;
      at.vy += ((to.y - at.y) * pull - at.vy * drag) * dt;
      at.vt += ((to.tilt - at.tilt) * 150 - at.vt * 17) * dt;
      at.x += at.vx * dt;
      at.y = Math.min(0, at.y + at.vy * dt);
      at.tilt += at.vt * dt;
    }
    can.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${at.tilt.toFixed(1)}deg)`;
    if (pouring) pour(dt);
    return !!held || !!auto || Math.abs(at.x) + Math.abs(at.y) + Math.abs(at.tilt) > 0.3;
  };

  const moveDrops = (dt: number) => {
    for (const drop of drops) {
      if (drop.landed !== null) {
        drop.landed += dt;
        continue;
      }
      drop.vy += GRAVITY * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (drop.y >= ground()) {
        drop.y = ground();
        drop.landed = 0;
        water(drop.x, pending.shift() ?? 0);
      }
    }
    drops = drops.filter((d) => d.landed === null || d.landed < 0.22);
    if (finishing && drops.every((d) => d.landed !== null)) {
      finishing = false;
      plants.forEach((p) => water(p.x, 1));
      save();
    }
  };

  const movePlants = (dt: number) => {
    stir.force *= Math.exp(-dt * 3.2);
    for (const patch of patches) patch.dry += (patch.to - patch.dry) * Math.min(1, dt * 3.5);
    if (straw && patches.every(({ dry }) => dry < 0.004)) {
      straw = null;
      for (const patch of patches) patch.dry = 0;
    }
    rainbow = Math.max(0, rainbow - dt);
    for (const p of plants) {
      p.nod += ((asleep(p) ? NOD : 0) - p.nod) * Math.min(1, dt * 1.6);
      p.speed += ((p.grown - p.shown) * 70 - p.speed * 9) * dt;
      p.shown = Math.max(0, p.shown + p.speed * dt);
      p.upSpeed += ((1 - p.up) * 120 - p.upSpeed * 11) * dt;
      p.up = Math.max(0, p.up + p.upSpeed * dt);
      p.leanSpeed += (-p.lean * 60 - p.leanSpeed * 4.5) * dt;
      p.lean = clamp(p.lean + p.leanSpeed * dt, -26, 26);
      p.cheer = Math.max(0, p.cheer - dt * 1.7);
    }
  };

  /** It has all day. Once there's water it goes, as fast as it can. */
  const moveSnail = (dt: number) => {
    if (!snail.here) return false;
    if (snail.leaving) snail.way = -1;
    else if (snail.x > width - edge - canWidth - 24) snail.way = -1;
    else if (snail.x < edge + 24) snail.way = 1;
    snail.x += snail.way * dt * (snail.leaving ? 46 : 5);
    if (snail.x < -30) snail.here = false;
    return snail.leaving;
  };

  const moveWeed = (dt: number) => {
    if (without < TUMBLEWEED && !weed.rolling) return false;
    if (!weed.rolling) {
      if (clock < weed.next || held || auto) return false;
      Object.assign(weed, { x: -24, y: ground() - 60, vy: 0, rolling: true });
    }
    weed.vy += 420 * dt;
    weed.x += 88 * dt;
    weed.y += weed.vy * dt;
    weed.turn += dt * 5;
    if (weed.y > ground() - 19) {
      weed.y = ground() - 19;
      weed.vy = -130 - Math.random() * 95;
    }
    if (weed.x > width + 30) {
      weed.rolling = false;
      weed.next = clock + 5;
    }
    return weed.rolling;
  };

  const moveButterfly = (dt: number) => {
    // It sleeps somewhere else, and the fireflies have the garden at night.
    if (!inBloom || sky.phase === "night") {
      if (!butterfly.here) return false;
      // Off it goes, until everything is in bloom again.
      butterfly.vy -= 500 * dt;
      butterfly.vx += 160 * dt;
    } else {
      if (!butterfly.here) {
        Object.assign(butterfly, { here: true, x: -20, y: 30, vx: 60, vy: 0, on: -1 });
      }
      if (butterfly.on < 0 || clock > butterfly.until) {
        butterfly.on = Math.floor(Math.random() * plants.length);
        butterfly.until = clock + 3.5 + Math.random() * 3;
      }
      const perch = perchOf(plants[butterfly.on].plot, pose(plants[butterfly.on], air()));
      const [dx, dy] = [perch.x - butterfly.x, perch.y - butterfly.y];
      const away = Math.hypot(dx, dy);
      const flutter = Math.min(1, away / 40);
      const hop = clamp(Math.abs(dx) * 0.5, 0, 46);
      butterfly.vx += (clamp(dx, -70, 70) * 9 - butterfly.vx * 4.4) * dt;
      butterfly.vy +=
        (clamp(dy - hop, -70, 70) * 11 -
          butterfly.vy * 5 +
          Math.sin(clock * 9) * 420 * flutter) *
        dt;
    }
    butterfly.x += butterfly.vx * dt;
    butterfly.y += butterfly.vy * dt;
    if (butterfly.y < -40) butterfly.here = false;
    return Math.hypot(butterfly.vx, butterfly.vy) > 8;
  };

  /** The breeze dies down before the garden rests, so it never stops dead. */
  const air = () => (still ? 0 : clamp((awakeUntil - performance.now()) / 2500, 0, 1));

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pen = { ctx, palette };
    const wind = air();
    const sway = (x: number) =>
      Math.sin(clock * 1.3 + x * 0.013) * 4.5 * wind +
      Math.sin(clock * 2.9 + x * 0.07) * 1.1 * wind +
      stir.force * Math.exp(-(((x - stir.x) / 42) ** 2));
    const night = sky.phase === "night";
    const place = { width, ground: ground(), sway, dryAt };
    drawSky(pen, sky, { width, ground: ground(), time: clock });
    if (rainbow > 0) {
      const strength = clamp((RAINBOW - rainbow) * 0.9, 0, 1) * clamp(rainbow / 1.6, 0, 1);
      drawRainbow(pen, { x: width / 2, ground: ground(), strength });
    }
    if (grass) drawGrass(pen, grass.far, straw && straw.far, place);
    if (grass) drawGrass(pen, grass.middle, straw && straw.middle, place);
    for (const p of plants) drawPlant(pen, p.plot, pose(p, wind));
    const sleepers = plants.filter((p) => p.plot.colour && asleep(p));
    for (let n = 0; n < Math.min(2, sleepers.length); n++) {
      const sleeper = sleepers[Math.floor((n + 0.5) * (sleepers.length / 2))] ?? sleepers[0];
      drawSnore(pen, { ...perchOf(sleeper.plot, pose(sleeper, wind)), time: clock, n });
    }
    ctx.fillStyle = mix(palette.ground, palette.dryGround, earthDry());
    ctx.fillRect(0, ground() - 3, width, GROUND + 4);
    if (grass) drawGrass(pen, grass.front, straw && straw.front, place);
    if (snail.here) drawSnail(pen, { x: snail.x, y: ground(), way: snail.way, time: clock, night });
    if (weed.rolling) drawTumbleweed(pen, weed);

    ctx.strokeStyle = palette.water;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const { x, y, vx, vy, landed } of drops) {
      if (landed !== null) continue;
      ctx.moveTo(x, y);
      ctx.lineTo(x - vx * 0.014, y - vy * 0.014);
    }
    ctx.stroke();
    // Where one lands, two smaller ones jump.
    ctx.fillStyle = palette.water;
    ctx.beginPath();
    for (const { x, y, landed } of drops) {
      if (landed === null) continue;
      const out = 2 + landed * 40;
      const high = 3 + Math.sin(Math.min(1, landed / 0.22) * Math.PI) * 6;
      for (const way of [-1, 1]) {
        ctx.moveTo(x + way * out + 1.1, y - high);
        ctx.arc(x + way * out, y - high, 1.1, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    if (night && inBloom) {
      drawFireflies(pen, { width, height, time: clock, glow: still ? 0.7 : Math.max(0.45, air()) });
    }

    if (butterfly.here) {
      const moving = Math.min(1, Math.hypot(butterfly.vx, butterfly.vy) / 30);
      const beat = Math.abs(Math.sin(clock * (2 + moving * 11)));
      drawButterfly(pen, {
        x: butterfly.x,
        y: butterfly.y,
        flap: air() > 0 ? beat : 0.8,
        tilt: clamp(butterfly.vx * 0.006, -0.5, 0.5),
      });
    }
  };

  const soaking = () => !still && patches.some(({ dry, to }) => Math.abs(dry - to) > 0.01);

  const tick = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    clock += dt;
    const canMoving = moveCan(dt);
    moveDrops(dt);
    if (!still) movePlants(dt);
    readSky();
    const flying = !still && moveButterfly(dt);
    const crawling = !still && moveSnail(dt);
    const rolling = !still && moveWeed(dt);
    draw();
    const busy =
      canMoving || drops.length > 0 || flying || crawling || rolling || rainbow > 0 || soaking();
    frame =
      onScreen && (busy || (!still && now < awakeUntil)) ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    awakeUntil = performance.now() + AWAKE;
    if (frame || !onScreen) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const save = () => {
    if (unsaved) onWatered(growth);
    unsaved = false;
  };

  /** What the canvas was last sized for, so that nothing is redrawn for no change. */
  let sizedFor = "";

  const resize = () => {
    const ratio = dense();
    width = box.clientWidth;
    height = box.clientHeight;
    canWidth = can.offsetWidth;
    canHeight = can.offsetHeight;
    edge = Math.max(0, width - can.offsetLeft - canWidth);
    if (!width) return;
    const now = [width, height, canWidth, canHeight, edge, ratio].join();
    if (now === sizedFor) return;
    sizedFor = now;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    grass = grassOf(palette, ratio);
    dryOut();
    plant();
    draw();
    wake();
  };

  /*
   * An installed app on Android can open before the screen has settled: its size, its
   * density and its text size can all change after the first drawing. So it's measured
   * again on each of those, as well as on the garden's own size.
   */
  const sizes = new ResizeObserver(resize);
  sizes.observe(box);
  sizes.observe(can);
  addEventListener("resize", resize);
  visualViewport?.addEventListener("resize", resize);
  let density: MediaQueryList | null = null;
  const watchDensity = () => {
    density?.removeEventListener("change", onDensity);
    density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    density.addEventListener("change", onDensity);
  };
  function onDensity() {
    resize();
    watchDensity();
  }
  watchDensity();
  void document.fonts?.ready.then(resize);
  const settled = requestAnimationFrame(() => requestAnimationFrame(resize));
  const sight = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) wake();
  });
  sight.observe(box);
  const theme = new MutationObserver(() => {
    palette = readPalette();
    grass = grassOf(palette, dense());
    if (straw) straw = grassOf(palette, dense(), true);
    tellEarth();
    draw();
  });
  theme.observe(document.documentElement, { attributeFilter: ["class"] });

  return {
    /** Keeps the can under the pointer. Both are distances from where it stands. */
    hold: (x: number, y: number) => {
      auto = null;
      held = {
        x: clamp(x, -can.offsetLeft, edge),
        y: clamp(y, canHeight - height - 12, 0),
      };
      wake();
    },
    letGo: () => {
      held = null;
      save();
      wake();
    },
    /** Waters everything without being carried. */
    waterAll: () => {
      if (auto || held) return;
      if (still) {
        plants.forEach((p) => water(p.x, 1));
        save();
        draw();
        return;
      }
      const from = Math.min(0, canWidth * 0.5 - 20);
      const to = edge - can.offsetLeft;
      auto = { time: 0, from, to, length: clamp((from - to) / 250, 1.6, 4.2) };
      wake();
    },
    /**
     * The plant at a point in the garden, which gives a little start at being
     * touched. Null if there's nothing there.
     */
    touch: (x: number, y: number) => {
      if (snail.here && Math.abs(snail.x - x) < 26 && y > ground() - 36) {
        wake();
        return { key: "snail", wild: false, x: snail.x, y: ground() - 34 };
      }
      let found: Plant | null = null;
      for (const p of plants) {
        const away = Math.abs(p.x - x);
        if (away < 22 && (!found || away < Math.abs(found.x - x))) found = p;
      }
      if (!found) return null;
      const top = perchOf(found.plot, pose(found));
      if (y < top.y - 30 || y > ground() + 8) return null;
      if (!still) {
        found.leanSpeed += (x < found.x ? 1 : -1) * 70;
        if (found.grown >= 1) found.cheer = 1;
        wake();
      }
      return { key: found.plot.key, wild: found.plot.colour === null, x: found.x, y: top.y };
    },
    /** Something brushed past. */
    brush: (x: number, y: number, speed: number) => {
      if (still) return;
      if (y > ground() - 80) {
        stir.x = x;
        stir.force = clamp(stir.force + clamp(speed, -30, 30) * 0.5, -22, 22);
      }
      for (const p of plants) {
        const reach = ground() - 20 - p.shown * 90;
        if (Math.abs(p.x - x) < 22 && y > reach) {
          p.leanSpeed += clamp(speed, -30, 30) * 4;
        }
      }
      wake();
    },
    setDays: (next: string[], saved: Growth, daysDry: number) => {
      days = next;
      without = daysDry;
      for (const key of Object.keys(growth)) delete growth[key];
      Object.assign(growth, saved);
      for (const p of plants) {
        p.grown = growth[p.plot.key] ?? 0;
        if (still) p.shown = p.grown;
      }
      if (!width) return;
      dryOut();
      plant();
      draw();
      wake();
    },
    /** The sky has changed. */
    look: () => {
      skyRead = 0;
      readSky();
      draw();
      wake();
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      frame = 0;
      onScreen = false;
      save();
      sizes.disconnect();
      removeEventListener("resize", resize);
      visualViewport?.removeEventListener("resize", resize);
      density?.removeEventListener("change", onDensity);
      cancelAnimationFrame(settled);
      sight.disconnect();
      theme.disconnect();
    },
  };
};

export type GardenScene = NonNullable<ReturnType<typeof createGarden>>;
