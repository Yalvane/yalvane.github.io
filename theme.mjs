const root = document.documentElement;
const button = document.querySelector(".theme-switch");
const system = matchMedia("(prefers-color-scheme: dark)");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const themeColors = document.querySelectorAll('meta[name="theme-color"]');
const [lightColor, darkColor] = [...themeColors].map(meta => meta.dataset.originalColor ?? meta.content);
const colors = { light: lightColor, dark: darkColor };
const captureBudget = 160;
let selection = root.dataset.theme;
let active;

function cancelReveal() {
  active?.skipTransition();
}

function applyTheme() {
  const selected = selection || (system.matches ? "dark" : "light");
  button.setAttribute("aria-pressed", String(selected === "dark"));
  // The early HTML bootstrap already applies the saved theme and its metadata.
  if (selection && root.dataset.theme !== selection) {
    root.dataset.theme = selection;
    for (const meta of themeColors) meta.content = colors[selection];
  }
}

function commitTheme() {
  const before = root.dataset.theme;
  applyTheme();
  if (root.dataset.theme !== before) document.dispatchEvent(new Event("yalvane:theme-end"));
}

function revealTheme() {
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  root.style.setProperty("--theme-center", `${x}px ${y}px`);
  root.style.setProperty("--theme-radius", `${radius}px`);
  root.dataset.themeReveal = "";

  const started = performance.now();
  const transition = document.startViewTransition(commitTheme);
  active = transition;
  const deadline = setTimeout(() => {
    transition.skipTransition();
    commitTheme();
  }, captureBudget);
  transition.ready.then(() => {
    clearTimeout(deadline);
    if (performance.now() - started > captureBudget) transition.skipTransition();
  }, () => clearTimeout(deadline));

  function finish() {
    clearTimeout(deadline);
    active = undefined;
    delete root.dataset.themeReveal;
    root.style.removeProperty("--theme-center");
    root.style.removeProperty("--theme-radius");
  }
  transition.finished.then(finish, finish);
}

function toggleTheme() {
  selection = (selection || (system.matches ? "dark" : "light")) === "dark" ? "light" : "dark";
  button.setAttribute("aria-pressed", String(selection === "dark"));
  document.dispatchEvent(new Event("yalvane:theme-start"));
  if (active) {
    active.skipTransition();
    commitTheme();
  } else if (reduce.matches || document.hidden || typeof document.startViewTransition !== "function") {
    commitTheme();
  } else {
    revealTheme();
  }
  try { localStorage.setItem("yalvane-theme", selection); } catch { /* The choice still applies to this page. */ }
}

if (CSS.supports("color", "light-dark(white, black)")) {
  applyTheme();
  button.hidden = false;
  button.addEventListener("click", toggleTheme);
  system.addEventListener("change", () => { if (!selection) applyTheme(); });
  reduce.addEventListener("change", () => { if (reduce.matches) cancelReveal(); });
  for (const event of ["wheel", "touchmove", "scroll"]) {
    window.addEventListener(event, cancelReveal, { passive: true });
  }
}
