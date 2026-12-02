const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const lifetime = new AbortController();
const { signal } = lifetime;

document.querySelector(".locale-switch").addEventListener("click", event => {
  const link = event.target.closest("[data-locale-link]");
  if (!link || link.hasAttribute("aria-current")) return;
  const target = new URL(link.href);
  const marker = document.querySelector(".mast").getBoundingClientRect().bottom + Math.min(innerHeight * .23, 170);
  const contains = element => {
    const box = element.getBoundingClientRect();
    return box.top <= marker && box.bottom > marker;
  };
  const section = [...document.querySelectorAll("main > section[id]")].find(contains);
  const projects = section?.id === "proyectos" ? [...section.querySelectorAll(".project[id]")].filter(contains) : [];
  const project = projects.find(item => "#" + item.id === location.hash) || projects[0];
  target.hash = project?.id || section?.id || "inicio";
  link.href = target.href;
}, { signal });

const root = document.documentElement;
const views = new IntersectionObserver(entries => {
  for (const { target, intersectionRatio } of entries) {
    target.closest(".service-tile").toggleAttribute("data-art-active", intersectionRatio >= .26 && !reduce.matches);
  }
}, { threshold: .26 });
const art = [...document.querySelectorAll(".service-art")];
function observeArt() {
  for (const illustration of art) {
    if (reduce.matches) {
      views.unobserve(illustration);
      illustration.closest(".service-tile").removeAttribute("data-art-active");
    } else views.observe(illustration);
  }
}
reduce.addEventListener("change", observeArt, { signal });
document.addEventListener("visibilitychange", () => {
  root.toggleAttribute("data-art-paused", document.hidden);
}, { signal });
window.addEventListener("pagehide", event => {
  if (event.persisted) return;
  views.disconnect();
  lifetime.abort();
}, { signal });
observeArt();

// WCAG 2.2.2: the looping service illustrations can be paused; the choice is remembered.
const artToggle = document.querySelector("[data-art-toggle]");
function holdArt(held, remember) {
  root.toggleAttribute("data-art-held", held);
  artToggle.textContent = held ? artToggle.dataset.labelPlay : artToggle.dataset.labelPause;
  if (remember) try { localStorage.setItem("yalvane-art", held ? "paused" : "playing"); } catch { /* Session only. */ }
}
let savedArt;
try { savedArt = localStorage.getItem("yalvane-art"); } catch { /* Storage unavailable. */ }
holdArt(savedArt === "paused", false);
const syncArtToggle = () => { artToggle.hidden = reduce.matches; };
syncArtToggle();
reduce.addEventListener("change", syncArtToggle, { signal });
artToggle.addEventListener("click", () => holdArt(!root.hasAttribute("data-art-held"), true), { signal });

const mouse = matchMedia("(hover: hover) and (pointer: fine)");
const members = document.querySelector(".members");
let preview, anchor, bounds, horizontal, vertical, pointer, previewFrame = 0;

function hidePreview() {
  anchor = undefined;
  preview?.removeAttribute("data-preview-open");
  cancelAnimationFrame(previewFrame);
  previewFrame = 0;
}

function positionPreview() {
  previewFrame = 0;
  const shift = (Math.max(0, Math.min(1, (pointer - bounds.left) / bounds.width)) - .5) * 14;
  preview.style.transform = `translate3d(${horizontal + shift}px,${vertical}px,0)`;
}

function showPreview(event) {
  if (!mouse.matches || reduce.matches || event.pointerType !== "mouse") return;
  const link = event.target.closest("[data-preview]");
  if (!link || anchor === link) return;
  hidePreview();
  const width = Math.min(218, innerWidth * .42);
  const height = width / 1.6;
  const member = link.closest(".member").getBoundingClientRect();
  const below = member.bottom + 12;
  const above = member.top - height - 12;
  if (below + height <= innerHeight - 12) vertical = below;
  else if (above >= document.querySelector(".mast").getBoundingClientRect().bottom + 12) vertical = above;
  else return;
  if (!preview) {
    preview = document.createElement("div");
    preview.className = "founder-preview";
    preview.setAttribute("aria-hidden", "true");
    const photo = new Image();
    photo.alt = "";
    preview.append(photo);
    document.body.append(preview);
  }
  anchor = link;
  bounds = link.getBoundingClientRect();
  pointer = event.clientX;
  horizontal = Math.max(18, Math.min(innerWidth - width - 18, bounds.left + bounds.width / 2 - width / 2));
  positionPreview();
  const photo = preview.firstElementChild;
  photo.src = link.dataset.preview;
  photo.decode().then(() => {
    if (anchor === link) preview.dataset.previewOpen = "";
  }, () => {});
}
members.addEventListener("pointerover", showPreview, { passive: true, signal });
members.addEventListener("pointermove", event => {
  if (!anchor || event.pointerType !== "mouse") return;
  pointer = event.clientX;
  if (!previewFrame) previewFrame = requestAnimationFrame(positionPreview);
}, { passive: true, signal });
members.addEventListener("pointerout", event => {
  if (anchor?.contains(event.target) && !anchor.contains(event.relatedTarget)) hidePreview();
}, { passive: true, signal });
members.addEventListener("pointerdown", hidePreview, { passive: true, signal });
for (const event of ["scroll", "resize", "pagehide"]) window.addEventListener(event, hidePreview, { passive: true, signal });
document.addEventListener("yalvane:theme-start", hidePreview, { signal });
document.addEventListener("visibilitychange", hidePreview, { signal });
mouse.addEventListener("change", hidePreview, { signal });
reduce.addEventListener("change", hidePreview, { signal });
