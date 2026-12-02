const fine = matchMedia("(hover: hover) and (pointer: fine)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const controls = new WeakMap();
let hovered;
let pressed;
let frame = 0;

export function registerControl(control) {
  const variant = control.matches(".contact-button") ? "main"
    : control.matches(".theme-switch,.locale-switch a,.dialog-head button,summary") ? "compact"
    : control.matches(".primary,.contact-copy") ? "button" : "link";
  const icons = control.matches(".wordmark") ? [] : [...control.querySelectorAll(
    ':scope > [aria-hidden="true"]:not(.cta-fill), .cta-disc')];

  control.dataset.flow = variant;
  for (const icon of icons) icon.dataset.flowIcon = "";
  controls.set(control, { control, icons, closesAt: 0 });
}

document.querySelectorAll("a, button, summary").forEach(registerControl);

const lookup = target => controls.get(target.closest?.("[data-flow]"));
const clamp = (value, size) => Math.max(0, Math.min(value, size));

function center({ control }) {
  for (const property of ["--flow-x", "--flow-y", "--flow-radius"]) control.style.removeProperty(property);
}

function leave() {
  if (!hovered) return;
  const { control, icons } = hovered;
  delete control.dataset.flowHover;
  for (const icon of icons) icon.style.removeProperty("transform");
  hovered.closesAt = reduced.matches ? 0 : performance.now() + (hovered.duration ?? 0);
  hovered = undefined;
  cancelAnimationFrame(frame);
  frame = 0;
}

document.addEventListener("pointerover", event => {
  if (event.pointerType !== "mouse" || !fine.matches) return;
  const next = lookup(event.target);
  if (!next || hovered === next || next.control.disabled) return;
  leave();
  hovered = next;
  const { control } = next;
  if (!reduced.matches) {
    const box = control.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = control;
    const left = box.left + control.clientLeft;
    const top = box.top + control.clientTop;
    next.duration ??= parseFloat(getComputedStyle(control).getPropertyValue("--flow-time"));
    next.box = { left, top, width, height };
    if (performance.now() >= next.closesAt && !control.matches(":focus-visible")) {
      const x = clamp(event.clientX - left, width);
      const y = clamp(event.clientY - top, height);
      const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1;
      control.style.setProperty("--flow-x", x + "px");
      control.style.setProperty("--flow-y", y + "px");
      control.style.setProperty("--flow-radius", radius + "px");
    }
  }
  control.dataset.flowHover = "";
}, { passive: true });

document.addEventListener("pointerout", event => {
  if (event.pointerType === "mouse" && hovered === lookup(event.target) &&
      hovered && !hovered.control.contains(event.relatedTarget)) leave();
}, { passive: true });

document.addEventListener("pointermove", event => {
  if (!hovered?.icons.length || event.pointerType !== "mouse" || reduced.matches) return;
  const state = hovered;
  state.point = { x: event.clientX, y: event.clientY };
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const { left, top, width, height } = state.box;
    const range = state.control.dataset.flow === "main" ? 6 : 3;
    const x = (clamp(state.point.x - left, width) / Math.max(1, width) - .5) * range;
    const y = (clamp(state.point.y - top, height) / Math.max(1, height) - .5) * range;
    for (const icon of state.icons) icon.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
  });
}, { passive: true });

document.addEventListener("focusin", event => {
  const state = lookup(event.target);
  if (state && state !== hovered && state.control.matches(":focus-visible")) center(state);
});

function release(event) {
  if (!pressed || (event && event.pointerId !== pressed.id)) return;
  delete pressed.control.dataset.flowPress;
  pressed = undefined;
}

document.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" || !event.isPrimary || event.button !== 0) return;
  const state = lookup(event.target);
  if (!state || state.control.disabled) return;
  release();
  center(state);
  pressed = { control: state.control, id: event.pointerId };
  state.control.dataset.flowPress = "";
}, { passive: true });
document.addEventListener("pointerup", release, { passive: true });
document.addEventListener("pointercancel", release, { passive: true });

fine.addEventListener("change", leave);
reduced.addEventListener("change", () => {
  if (hovered) center(hovered);
  leave();
});
function clearInput() {
  leave();
  release();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearInput();
});
window.addEventListener("pagehide", clearInput);
document.addEventListener("yalvane:theme-start", clearInput);
