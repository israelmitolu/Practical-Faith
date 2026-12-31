import type {
  BuiltInConfession,
  Category,
  CategoryOption,
  Confession,
  Mood,
  MoodOption,
  UserConfession,
} from "./types";
import { plain } from "./rich-text";
import { specialDay } from "./special-days";
import { isBuiltIn } from "./types";

export const confessions: BuiltInConfession[] = [
  // Faith Confessions
  {
    id: "faith-1",
    text: "I walk by faith, not by sight. I am fully convinced that God is able to do what He has promised.",
    scripture: "2 Corinthians 5:7, Romans 4:21",
    category: "faith",
    moods: ["anxious", "fearful", "discouraged"],
  },
  {
    id: "faith-2",
    text: "My faith is the victory that overcomes the world. I can do all things through Christ who strengthens me.",
    scripture: "1 John 5:4, Philippians 4:13",
    category: "faith",
    moods: ["discouraged", "overwhelmed"],
  },
  {
    id: "faith-3",
    text: "I live by faith in the Son of God, who loved me and gave Himself for me. I am filled with all joy and peace as I trust in Him.",
    scripture: "Galatians 2:20, Romans 15:13",
    category: "faith",
    moods: ["sad", "discouraged"],
  },

  // Peace Confessions
  {
    id: "peace-1",
    text: "The peace of God, which surpasses all understanding, guards my heart and mind in Christ Jesus.",
    scripture: "Philippians 4:7",
    category: "peace",
    moods: ["anxious", "overwhelmed"],
  },
  {
    id: "peace-2",
    text: "I will not let my heart be troubled or afraid, for I have the peace of Christ within me.",
    scripture: "John 14:27",
    category: "peace",
    moods: ["fearful", "anxious"],
  },
  {
    id: "peace-3",
    text: "I cast all my anxiety on Him because He cares for me. His perfect love casts out all fear from my life.",
    scripture: "1 Peter 5:7, 1 John 4:18",
    category: "peace",
    moods: ["anxious", "fearful"],
  },

  // Healing Confessions
  {
    id: "healing-1",
    text: "By the stripes of Jesus, I am healed. The Lord is my healer, and His healing power flows through me.",
    scripture: "Isaiah 53:5, Exodus 15:26",
    category: "healing",
    moods: ["discouraged", "sad"],
  },
  {
    id: "healing-2",
    text: "Christ has redeemed me from the curse, and I receive the blessing of divine health. Sickness and disease have no place in my body.",
    scripture: "Galatians 3:13, Psalm 103:3",
    category: "healing",
    moods: ["discouraged"],
  },
  {
    id: "healing-3",
    text: "I listen carefully to the Lord's voice and do what is right in His sight. He keeps me free from every disease because He is my healer.",
    scripture: "Exodus 15:26",
    category: "healing",
    moods: ["discouraged", "anxious"],
  },

  // Protection Confessions
  {
    id: "protection-1",
    text: "The Lord is my rock, my fortress, and my deliverer. In Him I take refuge; He is my shield and the horn of my salvation.",
    scripture: "Psalm 18:2",
    category: "protection",
    moods: ["fearful", "anxious"],
  },
  {
    id: "protection-2",
    text: "No weapon formed against me shall prosper. This is my heritage as a servant of the Lord.",
    scripture: "Isaiah 54:17",
    category: "protection",
    moods: ["fearful", "anxious"],
  },
  {
    id: "protection-3",
    text: "I dwell in the secret place of the Most High and abide under the shadow of the Almighty. He is my refuge and fortress.",
    scripture: "Psalm 91:1-2",
    category: "protection",
    moods: ["fearful", "anxious", "overwhelmed"],
  },

  // Prosperity Confessions
  {
    id: "prosperity-1",
    text: "The Lord blesses all the work of my hands. I am blessed in the city and blessed in the field.",
    scripture: "Deuteronomy 28:3-4",
    category: "prosperity",
    moods: ["discouraged", "hopeful"],
  },
  {
    id: "prosperity-2",
    text: "My God supplies all my needs according to His riches in glory in Christ Jesus. I am blessed to be a blessing.",
    scripture: "Philippians 4:19, Genesis 12:2",
    category: "prosperity",
    moods: ["anxious", "hopeful"],
  },
  {
    id: "prosperity-3",
    text: "As I delight myself in the Lord, He gives me the desires of my heart. I am like a tree planted by streams of water, prospering in all I do.",
    scripture: "Psalm 37:4, Psalm 1:3",
    category: "prosperity",
    moods: ["hopeful", "grateful"],
  },

  // Wisdom Confessions
  {
    id: "wisdom-1",
    text: "I have the mind of Christ. The wisdom that comes from heaven guides my decisions and actions.",
    scripture: "1 Corinthians 2:16, James 3:17",
    category: "wisdom",
    moods: ["overwhelmed", "anxious"],
  },
  {
    id: "wisdom-2",
    text: "The Lord gives me wisdom generously without finding fault. I ask in faith and receive divine insight for every situation.",
    scripture: "James 1:5-6",
    category: "wisdom",
    moods: ["overwhelmed", "anxious"],
  },
  {
    id: "wisdom-3",
    text: "God's Word is a lamp to my feet and a light to my path. I walk in wisdom and understanding.",
    scripture: "Psalm 119:105, Proverbs 4:7",
    category: "wisdom",
    moods: ["overwhelmed", "discouraged"],
  },

  // Strength Confessions
  {
    id: "strength-1",
    text: "The joy of the Lord is my strength. I am strong in the Lord and in the power of His might.",
    scripture: "Nehemiah 8:10, Ephesians 6:10",
    category: "strength",
    moods: ["discouraged", "overwhelmed", "sad"],
  },
  {
    id: "strength-2",
    text: "I can do all things through Christ who strengthens me. His power is made perfect in my weakness.",
    scripture: "Philippians 4:13, 2 Corinthians 12:9",
    category: "strength",
    moods: ["overwhelmed", "discouraged"],
  },
  {
    id: "strength-3",
    text: "Those who wait upon the Lord shall renew their strength. I mount up with wings like eagles; I run and am not weary; I walk and do not faint.",
    scripture: "Isaiah 40:31",
    category: "strength",
    moods: ["discouraged", "overwhelmed"],
  },

  // Identity Confessions
  {
    id: "identity-1",
    text: "I am a child of God, born of His Spirit. I am the righteousness of God in Christ Jesus.",
    scripture: "John 1:12, 2 Corinthians 5:21",
    category: "identity",
    moods: ["discouraged", "sad"],
  },
  {
    id: "identity-2",
    text: "I am God's masterpiece, created in Christ Jesus for good works which God prepared beforehand.",
    scripture: "Ephesians 2:10",
    category: "identity",
    moods: ["discouraged", "sad"],
  },
  {
    id: "identity-3",
    text: "I am more than a conqueror through Him who loves me. I am an ambassador for Christ, and God makes His appeal through me.",
    scripture: "Romans 8:37, 2 Corinthians 5:20",
    category: "identity",
    moods: ["discouraged", "fearful"],
  },

  // Daily Confessions
  {
    id: "daily-1",
    text: "This is the day the Lord has made; I will rejoice and be glad in it. His mercy and loving kindness are new every morning.",
    scripture: "Psalm 118:24, Lamentations 3:22-23",
    category: "daily",
    moods: ["joyful", "grateful", "peaceful"],
  },
  {
    id: "daily-2",
    text: "The Lord directs my steps today, and I delight in His way. He has plans to prosper me and not to harm me, plans to give me hope and a future.",
    scripture: "Psalm 37:23, Jeremiah 29:11",
    category: "daily",
    moods: ["hopeful", "peaceful"],
  },
  {
    id: "daily-3",
    text: "I set my mind on things above today, not on earthly things. I fix my thoughts on what is true, honorable, right, pure, lovely, and admirable.",
    scripture: "Colossians 3:2, Philippians 4:8",
    category: "daily",
    moods: ["anxious", "overwhelmed"],
  },
];

export const moodOptions: MoodOption[] = [
  { value: "joyful", label: "Joyful" },
  { value: "peaceful", label: "Peaceful" },
  { value: "anxious", label: "Anxious" },
  { value: "fearful", label: "Fearful" },
  { value: "sad", label: "Sad" },
  { value: "hopeful", label: "Hopeful" },
  { value: "grateful", label: "Grateful" },
  { value: "discouraged", label: "Discouraged" },
  { value: "overwhelmed", label: "Overwhelmed" },
];

export const categories: CategoryOption[] = [
  { value: "faith", label: "Faith" },
  { value: "peace", label: "Peace" },
  { value: "healing", label: "Healing" },
  { value: "protection", label: "Protection" },
  { value: "prosperity", label: "Prosperity" },
  { value: "wisdom", label: "Wisdom" },
  { value: "strength", label: "Strength" },
  { value: "identity", label: "Identity" },
  { value: "daily", label: "Daily" },
];

/** The categories a confession is filed under, whoever wrote it. */
export const categoriesOf = (confession: Confession) => {
  const names = isBuiltIn(confession)
    ? [confession.category]
    : confession.categories.map((name) => name.toLowerCase());
  return categories.filter((c) => names.includes(c.value));
};

/** Categories someone can file their own confession under. */
export const userCategories = categories.filter((c) => c.value !== "daily");

/**
 * One confession per calendar day, in the reader's own time zone. Goes through
 * the whole library before repeating, except on days that have their own.
 */
export const getDailyConfession = (date = new Date()): BuiltInConfession => {
  const special = specialDay(date)?.confession;
  if (special) return special;
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  // Stepping by 10 (27 confessions, no shared factor) varies the category daily.
  const index = (day * 10) % confessions.length;
  return confessions[index];
};

/** One from each category in turn, so that a long list doesn't start with fifty alike. */
const takeTurns = (list: BuiltInConfession[]) => {
  const turns = new Map<Category, number>();
  return list
    .map((item) => {
      const turn = turns.get(item.category) ?? 0;
      turns.set(item.category, turn + 1);
      return { item, turn };
    })
    .sort((a, b) => a.turn - b.turn)
    .map(({ item }) => item);
};

export const getByMood = (mood: Mood, verses: BuiltInConfession[]) => {
  const suits = (c: BuiltInConfession) => c.moods.includes(mood);
  return [...confessions.filter(suits), ...takeTurns(verses.filter(suits))];
};

/** What's on the device in a category: what someone wrote, and what came with the app. */
export const getByCategory = (
  category: Category,
  own: UserConfession[],
  verses: BuiltInConfession[]
) => ({
  // Older entries stored the label ("Healing"), so compare without case.
  own: own.filter((c) => c.categories.some((name) => name.toLowerCase() === category)),
  scripture: [...confessions, ...verses].filter((c) => c.category === category),
});

/** How much there is in a category. Their own public posts are only counted once. */
export const countIn = (
  category: Category,
  own: UserConfession[],
  verses: BuiltInConfession[],
  { posts, mine } = { posts: 0, mine: 0 }
) => {
  const here = getByCategory(category, own, verses);
  return {
    own: here.own.length,
    scripture: here.scripture.length,
    posts,
    all: here.own.length + here.scripture.length + Math.max(0, posts - mine),
  };
};

/** Those with these ids, in the same order. Leaves out any the app no longer has. */
export const getByIds = (ids: string[], verses: BuiltInConfession[]) => {
  const library = new Map([...confessions, ...verses].map((c) => [c.id, c]));
  return ids.flatMap((id) => library.get(id) ?? []);
};

const normalise = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'");

/** Confessions containing every word of the query, in any order. */
export const searchConfessions = (
  query: string,
  own: UserConfession[],
  verses: BuiltInConfession[]
): Confession[] => {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return [...own, ...confessions, ...verses].filter((confession) => {
    const details = isBuiltIn(confession)
      ? [confession.scripture, confession.category, ...confession.moods]
      : confession.categories;
    const haystack = normalise([plain(confession.text), ...details].join(" "));
    return words.every((word) => haystack.includes(word));
  });
};
