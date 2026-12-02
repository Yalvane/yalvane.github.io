const root = document.documentElement;
const mast = document.querySelector(".mast");
const opening = document.querySelector(".opening");
const scene = opening.querySelector(".scene");
const mark = scene.querySelector(".mark-travel");
const copy = scene.querySelector(".hero-copy");
const jump = scene.querySelector(".work-jump");
const work = document.querySelector(".work");
const slots = [...document.querySelectorAll(".project-featured .project-slot")];
const planes = slots.map(slot => slot.firstElementChild);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 700px)");
const lifetime = new AbortController();
const { signal } = lifetime;
const clamp = value => Math.min(1, Math.max(0, value));
const mix = (a, b, t) => a + (b - a) * t;
const span = (t, from, to) => {
  const weight = clamp((t - from) / (to - from));
  return weight * weight * (3 - 2 * weight);
};
const translate = (x, y) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;

let geometry;
let last;
let frame = 0;
let measureFrame = 0;
let prepared = false;

function clearScene() {
  for (const node of [mark, ...planes]) node.removeAttribute("style");
  for (const slot of slots) slot.style.removeProperty("clip-path");
  delete root.dataset.flight;
}

function prepare() {
  prepared = true;
  for (const plane of planes) {
    const image = plane.querySelector("img");
    image.loading = "eager";
    image.decode().then(() => { plane.dataset.flightReady = ""; }).catch(() => {});
  }
}

function measure() {
  measureFrame = 0;
  if (!root.hasAttribute("data-motion")) return;
  const y = scrollY;
  const origin = mark.offsetParent.getBoundingClientRect();
  const mastHeight = mast.offsetHeight;
  const sceneBox = scene.getBoundingClientRect();
  const openingBox = opening.getBoundingClientRect();
  const protectedAreas = [copy, jump].map(node => {
    const box = node.getBoundingClientRect();
    return { left: box.left - 6, right: box.right + 6, top: box.top - sceneBox.top - 6, bottom: box.bottom - sceneBox.top + 6 };
  });
  const destinations = slots.map(slot => {
    const box = slot.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + y + box.height / 2, left: box.left,
      top: box.top + y, width: box.width, height: box.height };
  });
  geometry = {
    start: Math.max(0, openingBox.top + y - mastHeight),
    end: Math.min(destinations[0].top - innerHeight * .47, work.getBoundingClientRect().top + y - mastHeight - 18),
    width: root.clientWidth,
    height: innerHeight,
    x: origin.left + origin.width * .5,
    y: origin.top - sceneBox.top + origin.height * .54 + mastHeight,
    destinations, protectedAreas, mastHeight,
    sceneLimit: openingBox.bottom + y - sceneBox.height,
    compact: compact.matches,
  };
  last = undefined;
  if (!prepared && y > geometry.start && y < geometry.end) prepare();
  // Geometry and the first pose fit in the same frame after scrolling starts.
  cancelAnimationFrame(frame);
  paint();
}

function protectCopy(slot, target, scroll, sceneTop, pose) {
  const angle = Math.abs(pose.turn) * Math.PI / 180;
  const rX = (target.width * Math.cos(angle) + target.height * Math.sin(angle)) * pose.scale / 2;
  const rY = (target.width * Math.sin(angle) + target.height * Math.cos(angle)) * pose.scale / 2;
  const x = target.x + pose.left;
  const y = target.y - scroll + pose.top;
  const top = target.top - scroll;
  // Clip the untransformed slot, so the protected areas stay in place as its image moves.
  const holes = geometry.protectedAreas.flatMap(area => {
    const { left, right } = area;
    const above = area.top + sceneTop;
    const below = area.bottom + sceneTop;
    if (left >= x + rX || right <= x - rX || above >= y + rY || below <= y - rY) return [];
    return [`M${(left - target.left).toFixed(1)} ${(above - top).toFixed(1)}h${(right - left).toFixed(1)}v${(below - above).toFixed(1)}h-${(right - left).toFixed(1)}Z`];
  });
  slot.style.clipPath = holes.length ? `path(evenodd, "M-${geometry.width} ${(-top - geometry.height).toFixed(1)}h${geometry.width * 3}v${geometry.height * 3}h-${geometry.width * 3}Z ${holes.join(" ")}")` : "";
}

function paint() {
  frame = 0;
  if (!geometry || document.hidden) return;
  const y = scrollY;
  const { start, end, width, height, x, y: originY, destinations, compact, sceneLimit, mastHeight } = geometry;
  const t = clamp((y - start) / Math.max(1, end - start));
  const before = last;
  if (t === before) return;
  last = t;
  if (t === 0 || t === 1) {
    if (root.hasAttribute("data-flight")) clearScene();
    return;
  }

  const entering = !root.hasAttribute("data-flight");
  if (entering) {
    root.dataset.flight = "";
    delete root.dataset.markSweep;
  }
  const approach = span(t, .07, .54);
  const shift = width * (compact ? .04 : .09) * approach;
  if (entering || before === undefined || Math.min(t, .62) !== Math.min(before, .62)) {
    mark.style.transform = translate(-shift, 22 * approach) + ` scale(${1 + .42 * approach})`;
    mark.style.opacity = 1 - span(t, .2, .62);
  }
  const sceneTop = Math.min(mastHeight, sceneLimit - y);
  const settle = span(t, .51, .998);
  for (const [index, plane] of planes.entries()) {
    const launch = span(t, .16 + .07 * index, .58);
    const target = destinations[index];
    const poseX = width * (index ? .72 : .31);
    const poseY = height * (compact ? (index ? .28 : .65) : (index ? .37 : .76));
    const poseWidth = width * (compact ? .61 : .36);
    const left = mix(mix(x - shift, poseX, launch), target.x, settle) - target.x;
    const top = mix(mix(originY, poseY, launch), target.y - y, settle) - (target.y - y);
    const scale = mix(mix(.22, poseWidth / target.width, launch), 1, settle);
    const turn = (index ? 7 : -7) * launch * (1 - settle);
    plane.style.opacity = mix(launch, 1, settle);
    plane.style.transform = translate(left, top) + ` rotate(${turn}deg) scale(${scale})`;
    protectCopy(slots[index], target, y, sceneTop, { left, top, scale, turn });
  }
}

function requestPaint() {
  if (!frame && geometry && !document.hidden) frame = requestAnimationFrame(paint);
}

function scrollChanged() {
  if (!geometry) {
    queueMeasure();
    return;
  }
  const y = scrollY;
  if ((last === 0 && y <= geometry.start) || (last === 1 && y >= geometry.end)) return;
  if (!prepared && y > geometry.start && y < geometry.end) prepare();
  requestPaint();
}

function preference() {
  root.toggleAttribute("data-motion", !reduce.matches);
  if (reduce.matches) {
    delete root.dataset.markSweep;
    cancelAnimationFrame(frame);
    frame = 0;
    geometry = undefined;
    clearScene();
  }
}

function queueMeasure() {
  if (!root.hasAttribute("data-motion") || document.hidden) return;
  if (scrollY === 0 && !root.hasAttribute("data-flight")) {
    geometry = undefined;
    measureWhenIdle();
    return;
  }
  if (!measureFrame) measureFrame = requestAnimationFrame(measure);
}

// At the top of the page, geometry and the flight images are prepared while the browser is idle,
// so the first scrolled frame only paints the pose.
let idleMeasure = 0;
const whenIdle = window.requestIdleCallback ?? (callback => setTimeout(callback, 200));
const cancelIdle = window.cancelIdleCallback ?? clearTimeout;
function measureWhenIdle() {
  cancelIdle(idleMeasure);
  idleMeasure = whenIdle(() => {
    idleMeasure = 0;
    if (geometry || scrollY !== 0 || !root.hasAttribute("data-motion") || document.hidden) return;
    measure();
    if (!prepared) prepare();
  }, { timeout: 2000 });
}

const resize = new ResizeObserver(queueMeasure);
resize.observe(scene);
resize.observe(document.querySelector(".work-grid"));
window.addEventListener("resize", queueMeasure, { passive: true, signal });
window.addEventListener("scroll", scrollChanged, { passive: true, signal });
document.addEventListener("yalvane:theme-end", requestPaint, { signal });
reduce.addEventListener("change", () => {
  preference();
  if (!reduce.matches) queueMeasure();
}, { signal });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) delete root.dataset.markSweep;
  else if (geometry) requestPaint();
  else queueMeasure();
}, { signal });
window.addEventListener("pageshow", event => { if (event.persisted) queueMeasure(); }, { signal });
window.addEventListener("pagehide", event => {
  delete root.dataset.markSweep;
  cancelAnimationFrame(frame);
  cancelAnimationFrame(measureFrame);
  frame = measureFrame = 0;
  if (!event.persisted) {
    resize.disconnect();
    lifetime.abort();
  }
}, { signal });

preference();
if (!reduce.matches && matchMedia("(hover: hover) and (pointer: fine)").matches && !location.hash && scrollY === 0 &&
    performance.getEntriesByType("navigation")[0]?.type !== "back_forward") {
  try {
    if (!sessionStorage.getItem("yalvane-organic-intro")) {
      sessionStorage.setItem("yalvane-organic-intro", "seen");
      root.dataset.markSweep = "";
    }
  } catch { /* Keep the logo static if session storage is unavailable. */ }
}
mark.querySelector(".mark-sweep").addEventListener("animationend", () => delete root.dataset.markSweep, { once: true, signal });
