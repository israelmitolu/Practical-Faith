/* The colour of the browser's own bar, or a phone's strip for the time, to match the page. */

const PAGE = { light: "#ffffff", dark: "#0d1210" };

let dark = false;
/** What's at the top of the page in place of its usual colour, in each theme. */
let over: { light: string; dark: string } | null = null;

const paint = () => {
  const colour = (over ?? PAGE)[dark ? "dark" : "light"];
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", colour));
};

export const setBarTheme = (isDark: boolean) => {
  dark = isDark;
  paint();
};

export const setBarOver = (colours: typeof over) => {
  over = colours;
  paint();
};
