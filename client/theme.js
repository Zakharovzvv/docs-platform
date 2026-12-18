// Runs before the first paint, so a dark page does not flash white.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem("docs-theme");
  } catch {}
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
