import { registerControl } from "./buttons.mjs";
import { canAnimate, play } from "./ui-motion.mjs";

const root = document.documentElement;
const dialog = document.querySelector(".profile-dialog");
const sheet = dialog.querySelector(".profile-sheet");
const content = dialog.querySelector(".profile-copy");
const dismiss = dialog.querySelector("button");
let opener;
let animation;
let closing = false;

function collapsedPose() {
  const anchor = opener.getBoundingClientRect();
  const panel = sheet.getBoundingClientRect();
  const x = (anchor.left + anchor.width / 2 - panel.left - panel.width / 2) * .42;
  const y = (anchor.top + anchor.height / 2 - panel.top - panel.height / 2) * .44;
  return { transform: `translate3d(${x}px,${y}px,0) scale(.84)`, opacity: 0 };
}

function finishClose() {
  animation?.cancel();
  animation = undefined;
  dialog.close();
  delete root.dataset.overlay;
  opener?.focus({ preventScroll: true });
  closing = false;
}

function close() {
  if (closing || !dialog.open) return;
  if (!canAnimate()) {
    finishClose();
    return;
  }
  closing = true;
  const currentStyle = getComputedStyle(sheet);
  const pose = { transform: currentStyle.transform, opacity: currentStyle.opacity };
  animation?.cancel();
  animation = play(sheet, [pose, collapsedPose()], 210, { fill: "both" });
  animation.finished.then(finishClose, () => {});
}

function open(founder) {
  if (dialog.open) return;
  opener = founder;
  const member = document.querySelector(founder.hash);
  const copy = member.querySelector(".member-copy");
  const title = document.createElement("h2");
  title.id = "profile-title";
  title.append(...[...copy.querySelector("h3").childNodes].map(node => node.cloneNode(true)));
  const role = copy.querySelector(".role").cloneNode(true);
  const bio = copy.querySelector(".role + p").cloneNode(true);
  const details = copy.querySelector(".disclosure-body p").cloneNode(true);
  const links = copy.querySelector(".text-links").cloneNode(true);
  links.querySelectorAll("a").forEach(registerControl);
  content.replaceChildren(title, role, bio, details, links);
  dialog.querySelector(".profile-monogram").textContent = member.querySelector(".initials").textContent.trim();
  root.dataset.overlay = "profile";
  dialog.showModal();
  sheet.scrollTop = 0;
  if (canAnimate()) {
    animation = play(sheet, [collapsedPose(), { transform: "none", opacity: 1 }], 330);
  }
}

if (typeof dialog.showModal === "function") {
  for (const founder of document.querySelectorAll("[data-founder]")) {
    founder.setAttribute("aria-haspopup", "dialog");
    founder.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(founder);
    });
  }
  dismiss.addEventListener("click", close);
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) close();
    else if (event.target.closest('a[href^="#"]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      finishClose();
    }
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open && root.dataset.overlay === "profile") delete root.dataset.overlay;
  });
}
