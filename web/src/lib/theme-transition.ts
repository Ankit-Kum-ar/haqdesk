import { flushSync } from "react-dom";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => void;
};

/** Switch theme inside a View Transition when supported by the browser. */
export function toggleThemeWithTransition(
  nextTheme: string,
  setTheme: (theme: string) => void
) {
  const transitionDoc = document as ViewTransitionDocument;

  if (!transitionDoc.startViewTransition) {
    setTheme(nextTheme);
    return;
  }

  transitionDoc.startViewTransition(() => {
    flushSync(() => {
      setTheme(nextTheme);
    });
  });
}
