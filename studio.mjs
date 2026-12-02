const root = document.documentElement;
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const mark = document.querySelector("[data-studio=hero]");
const trigger = mark.querySelector("[data-mark-trigger]");
const foil = mark.querySelector("[data-mark-light]");
const scenes = new Map([...document.querySelectorAll("[data-studio]")].map(node => [node, {
  node, kind: node.dataset.studio,
  light: node.querySelector("[data-studio-light]"),
  tilt: node.querySelector("[data-studio-tilt]"),
}]));
const clamp = n => Math.max(-1, Math.min(1, n));
let current;
let aimX = 0, aimY = 0, x = 0, y = 0, vx = 0, vy = 0;
let frame = 0, previous = 0, energyTimer = 0;
let box;

function suspended() {
  return document.hidden || root.hasAttribute("data-flight") || root.hasAttribute("data-overlay");
}

function clear() {
  cancelAnimationFrame(frame);
  frame = previous = 0;
  if (current) {
    current.node.removeAttribute("data-studio-active");
    current.light?.style.removeProperty("transform");
    current.tilt?.style.removeProperty("transform");
    if (current.kind === "hero") foil.style.removeProperty("transform");
  }
  current = box = undefined;
  aimX = aimY = x = y = vx = vy = 0;
}

function paint(now) {
  frame = 0;
  if (!current || suspended() || reduce.matches || !fine.matches) {
    clear();
    return;
  }
  const step = Math.min(1.8, (now - (previous || now - 16.7)) / 16.7);
  previous = now;
  vx = (vx + (aimX - x) * .14 * step) * .69 ** step;
  vy = (vy + (aimY - y) * .14 * step) * .69 ** step;
  x += vx * step;
  y += vy * step;
  const { light, tilt, kind } = current;
  if (light) light.style.transform = `translate(calc(-50% + ${x * box.width * .42}px),calc(-50% + ${y * box.height * .42}px))`;
  if (kind === "hero") {
    tilt.style.transform = `perspective(920px) translate3d(${x * 10}px,${y * 8}px,0) rotate(-6deg) rotateX(${-y * 10}deg) rotateY(${x * 13}deg)`;
    foil.style.transform = `translate3d(${x * 60}%,${y * 19}%,0) rotate(-19deg)`;
  } else if (tilt) {
    const project = kind === "project";
    tilt.style.transform = `perspective(850px) translate3d(${x * 6}px,${y * 5}px,0) rotateX(${-y * 3.2}deg) rotateY(${x * 4.1}deg) scale(${project ? 1.048 : 1.023})`;
  }

  if (Math.abs(aimX - x) + Math.abs(aimY - y) + Math.abs(vx) + Math.abs(vy) > .006) requestPaint();
  else if (!current.node.matches(":hover")) clear();
  else previous = 0;
}

function requestPaint() {
  if (!frame) frame = requestAnimationFrame(paint);
}

function leave() {
  if (!current) return;
  aimX = aimY = 0;
  requestPaint();
}

document.addEventListener("pointermove", event => {
  if (!fine.matches || reduce.matches || suspended() || event.pointerType !== "mouse") return;
  const node = event.target.closest("[data-studio]");
  if (!node) {
    leave();
    return;
  }
  const next = scenes.get(node);
  if (current !== next) {
    clear();
    current = next;
    box = node.getBoundingClientRect();
    node.dataset.studioActive = "";
  }
  aimX = clamp(2 * (event.clientX - box.left) / box.width - 1);
  aimY = clamp(2 * (event.clientY - box.top) / box.height - 1);
  requestPaint();
}, { passive: true });
document.addEventListener("pointerout", event => {
  if (event.pointerType === "mouse" && current && !current.node.contains(event.relatedTarget)) leave();
}, { passive: true });

function endEnergy() {
  clearTimeout(energyTimer);
  delete mark.dataset.energized;
}

trigger.hidden = false;
trigger.addEventListener("click", () => {
  if (suspended() || mark.hasAttribute("data-energized")) return;
  mark.dataset.energized = "";
  energyTimer = setTimeout(endEnergy, reduce.matches ? 250 : 920);
});

const state = new MutationObserver(() => {
  if (!suspended()) return;
  clear();
  endEnergy();
});
state.observe(root, { attributes: true, attributeFilter: ["data-flight", "data-overlay"] });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  clear();
  endEnergy();
});
window.addEventListener("scroll", () => { if (current) clear(); }, { passive: true });
window.addEventListener("resize", clear, { passive: true });
window.addEventListener("pagehide", () => { clear(); endEnergy(); });
fine.addEventListener("change", clear);
reduce.addEventListener("change", () => { clear(); endEnergy(); });

const process = document.querySelector(".process-steps");
if (process) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    if (!reduce.matches) process.dataset.processSeen = "";
    observer.disconnect();
  }, { threshold: .24 });
  observer.observe(process);
}
