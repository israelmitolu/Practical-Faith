import { useEffect } from "react";

const APP_NAME = "Practical Faith";

/** Names the browser tab after the page. Call with no title on the home page. */
export const useTitle = (title?: string) => {
  useEffect(() => {
    document.title = title
      ? `${title} | ${APP_NAME}`
      : `${APP_NAME}: daily biblical confessions`;
  }, [title]);
};
