import { canAnimate, play, seamEase } from "./ui-motion.mjs";

const root = document.documentElement;
const mast = document.querySelector(".mast");
const nav = mast.querySelector(".wide-nav");
const indicator = nav.querySelector(".nav-indicator");
const sections = [...document.querySelectorAll("main > section[id]")];
const sectionIds = new Set(sections.map(section => section.id));
const links = [...mast.querySelectorAll('a[href^="#"]')].filter(link => sectionIds.has(link.hash.slice(1)));
const navLinks = links.filter(link => nav.contains(link));
const positions = new Map();
const menus = [...mast.querySelectorAll("[data-nav-menu]")];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const lifetime = new AbortController();
const { signal } = lifetime;
let active;
let spy;
let mastHeight;
let viewportHeight;
let travel;
let arrival;

function positionIndicator() {
  const position = positions.get(active);
  indicator.toggleAttribute("data-shown", Boolean(position));
  if (position) indicator.style.transform = position;
}

function updateActive(section) {
  if (active === section.id) return;
  active = section.id;
  for (const link of links) {
    if (link.hash === "#" + active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  positionIndicator();
}

function observeSections() {
  const height = mast.offsetHeight;
  const viewport = innerHeight;
  const origin = nav.getBoundingClientRect();
  positions.clear();
  if (origin.width) {
    for (const link of navLinks) {
      const box = link.getBoundingClientRect();
      positions.set(link.hash.slice(1), `translate3d(${box.left - origin.left}px,0,0) scaleX(${box.width})`);
    }
  }
  positionIndicator();
  if (height === mastHeight && viewport === viewportHeight) return;
  mastHeight = height;
  viewportHeight = viewport;
  spy?.disconnect();
  if (viewport < 2) return;
  const marker = Math.min(viewport - 2, height + Math.round(Math.min(viewport * .23, 170)));
  spy = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) updateActive(entry.target);
  }, { rootMargin: `${-marker}px 0px ${marker + 2 - viewport}px` });
  sections.forEach(section => spy.observe(section));
}

function prepare(target) {
  const disclosure = target.matches(".member") && target.querySelector("[data-profile]");
  if (disclosure) disclosure.open = true;
}

function stopTravel() {
  travel?.cancel();
  arrival?.cancel();
  travel = arrival = undefined;
}

function go(target) {
  stopTravel();
  const from = document.getElementById(active);
  // Settle an expanding profile before measuring anchors below it.
  root.dataset.anchorMeasure = "";
  prepare(target);
  const headline = target.querySelector("h1, h2, h3, h4");
  if (headline) {
    headline.tabIndex = -1;
    headline.focus({ preventScroll: true });
  }
  const offset = target.getBoundingClientRect().top - mast.offsetHeight - 14;
  const start = scrollY;
  const top = target.id === "inicio" ? 0 : Math.max(0, Math.min(root.scrollHeight - innerHeight, offset + start));
  delete root.dataset.anchorMeasure;
  const distance = top - start;
  const direction = Math.sign(distance);
  const destination = target.querySelector(".section-intro, .hero-copy h1");
  if (!canAnimate() || Math.abs(distance) < 8) {
    window.scrollTo({ top, behavior: "instant" });
    return;
  }
  if (!destination) {
    window.scrollTo({ top, behavior: "smooth" });
    return;
  }

  const duration = Math.min(820, Math.max(480, 400 + Math.sqrt(Math.abs(distance)) * 5));
  const outgoing = from !== target && from?.querySelector(".section-intro, .hero-copy h1");
  const leave = outgoing && play(outgoing, [
    { transform: "none" },
    { transform: `translateY(${-direction * 12}px) scale(.974)` },
  ], 220, { fill: "forwards" });

  // The same browser timeline drives travel progress and the overlap of both compositions.
  const clock = new Animation(new KeyframeEffect(null, [], { duration, easing: seamEase }), document.timeline);
  clock.play();
  let frame;
  let revealed = false;
  function step() {
    const progress = clock.effect.getComputedTiming().progress ?? 1;
    window.scrollTo({ top: start + distance * progress, behavior: "instant" });
    if (!revealed && Math.abs(distance * (1 - progress)) < innerHeight * .64) {
      revealed = true;
      const shift = direction * 23;
      const clip = { clipPath: direction > 0 ? "inset(0 0 15% 0)" : "inset(15% 0 0 0)" };
      arrival = play(destination, [
        { transform: `translateY(${shift}px) scale(.975)`, opacity: .72, ...clip },
        { transform: "none", opacity: 1, clipPath: "inset(0 0 0 0)" },
      ], 355);
    }
    if (progress < 1) frame = requestAnimationFrame(step);
    else {
      clock.cancel();
      leave?.cancel();
      travel = undefined;
    }
  }
  travel = { cancel() { cancelAnimationFrame(frame); clock.cancel(); leave?.cancel(); } };
  step();
}

document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.classList.contains("skip")) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  for (const menu of menus) menu.open = false;
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  go(target);
}, { signal });

document.addEventListener("pointerdown", event => {
  for (const menu of menus) if (menu.open && !menu.contains(event.target)) menu.open = false;
}, { signal });

document.addEventListener("keydown", event => {
  if (["Tab", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown", " "].includes(event.key)) stopTravel();
  if (event.key !== "Escape") return;
  const open = menus.find(menu => menu.open);
  if (!open) return;
  open.open = false;
  open.querySelector("summary").focus();
}, { signal });

function readAnchor() {
  stopTravel();
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  prepare(target);
}

const resize = new ResizeObserver(observeSections);
resize.observe(mast);
resize.observe(nav);
window.addEventListener("resize", observeSections, { passive: true, signal });
window.addEventListener("hashchange", readAnchor, { signal });
for (const type of ["wheel", "touchstart", "pointerdown", "popstate", "resize"]) {
  window.addEventListener(type, stopTravel, { passive: true, signal });
}
reduce.addEventListener("change", stopTravel, { signal });
window.addEventListener("pagehide", event => {
  stopTravel();
  if (event.persisted) return;
  resize.disconnect();
  spy?.disconnect();
  lifetime.abort();
}, { signal });
readAnchor();

