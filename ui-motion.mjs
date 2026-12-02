const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
export const seamEase = "cubic-bezier(.22,.72,.24,1)";

export function canAnimate() {
  return typeof root.animate === "function" && !reduce.matches && !document.hidden;
}

export function play(node, frames, duration, options) {
  return node.animate(frames, { duration, easing: seamEase, ...options });
}
