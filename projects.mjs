import { canAnimate, play } from "./ui-motion.mjs";

const root = document.documentElement;
const grid = document.querySelector(".work-grid");
const projects = [...grid.querySelectorAll(".project")];
const dialog = document.querySelector(".project-dialog");
const titleOf = project => document.getElementById(project.getAttribute("aria-labelledby"));
if (typeof dialog.showModal === "function") {
  const sheet = dialog.querySelector(".dialog-sheet");
  const figure = dialog.querySelector(".dialog-image");
  const views = dialog.querySelector(".dialog-views");
  const devices = [...views.querySelectorAll("button")];
  const steps = [...dialog.querySelectorAll("[data-project-step]")];
  const dismiss = dialog.querySelector(".dialog-head button");
  const caseNotes = dialog.querySelector(".case-notes");
  const caseBody = caseNotes.querySelector(".case-body");
  const copy = [dialog.querySelector(".dialog-head"), dialog.querySelector(".dialog-route"), views,
    dialog.querySelector(".dialog-facts"), dialog.querySelector(".dialog-actions")];
  const fields = Object.fromEntries(["genre", "credit", "description", "goal", "tech-heading", "tech", "link", "repository", "original"]
    .map(name => [name, dialog.querySelector(".dialog-" + name)]));
  const buttons = [...grid.querySelectorAll("[data-project-inspect]")];
  const parameter = "proyecto";
  let current;
  let origin;
  let opener;
  let ghost;
  let concealed;
  let motion = [];
  let closing = false;
  let pendingDevice;
  let captureVersion = 0;
  let outgoing;
  let change;
  let caseTemplate;

  function neighbor(project, offset) {
    return projects[(projects.indexOf(project) + offset + projects.length) % projects.length];
  }

  function route() {
    return projects.find(project => project.id === new URLSearchParams(location.search).get(parameter));
  }

  function clearFlight() {
    motion.forEach(animation => animation.cancel());
    motion = [];
    ghost?.remove();
    ghost = undefined;
    concealed?.removeAttribute("data-transferred");
    concealed = undefined;
    delete dialog.dataset.sharedImage;
  }

  function usable(box) {
    return box.width > 1 && box.height > 1 && box.bottom > 0 && box.top < innerHeight;
  }

  function paintedRect(image, ratio) {
    const box = image.getBoundingClientRect();
    if (getComputedStyle(image).objectFit !== "contain") return box;
    const width = Math.min(box.width, box.height * ratio);
    const height = width / ratio;
    return new DOMRect(box.left + (box.width - width) / 2, box.top + (box.height - height) / 2, width, height);
  }

  function stopSwap() {
    change?.cancel();
    change = undefined;
    outgoing?.remove();
    outgoing = undefined;
  }

  function transfer(source, from, to, closingFlight = false) {
    if (!source.complete || !source.naturalWidth || !canAnimate() || !usable(from) || !usable(to)) return null;
    clearFlight();
    const clip = document.createElement("img");
    clip.className = "project-transfer";
    clip.alt = "";
    clip.setAttribute("aria-hidden", "true");
    Object.assign(clip.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px" });
    clip.src = source.currentSrc || source.src;
    dialog.append(clip);
    ghost = clip;
    concealed = source;
    source.dataset.transferred = "";
    dialog.dataset.sharedImage = closingFlight ? "out" : "in";
    const flight = play(clip, [
      { transform: `translate3d(${from.left - to.left}px,${from.top - to.top}px,0) scale(${from.width / to.width},${from.height / to.height})` },
      { transform: "none" },
    ], closingFlight ? 320 : 435, { fill: "both" });
    motion = [flight];
    const midpoint = { transform: "translateY(0)", opacity: 1 };
    const edge = { transform: `translateY(${closingFlight ? -8 : 12}px)`, opacity: 0 };
    for (const part of copy) {
      if (part.hidden) continue;
      motion.push(play(part, closingFlight ? [midpoint, edge] : [edge, midpoint],
        closingFlight ? 170 : 285, { delay: closingFlight ? 0 : 115, fill: "both" }));
    }
    return flight;
  }

  function selectCapture(project, device, direction = 0, waitForImage = false) {
    const version = ++captureVersion;
    pendingDevice = device;
    const source = project.querySelector(".project-fly img");
    const mobile = device === "mobile" && project.dataset.mobile;
    const image = document.createElement("img");
    image.alt = mobile ? `${figure.dataset.mobileAlt} · ${titleOf(project).textContent}` : source.alt;
    image.decoding = "async";
    image.src = mobile || source.currentSrc || source.src;

    function mount() {
      if (version !== captureVersion || closing) return;
      const previous = direction && canAnimate() && figure.querySelector("img");
      const bounds = previous && previous.getBoundingClientRect();
      const opacity = previous && getComputedStyle(previous).opacity;
      stopSwap();
      figure.dataset.device = device;
      for (const button of devices) button.setAttribute("aria-pressed", String(button.dataset.device === device));
      fields.original.href = mobile || source.srcset.split(",").at(-1)?.trim().split(/\s+/)[0] || source.src;
      fields.original.hidden = false;
      figure.replaceChildren(image);
      if (bounds?.width) {
        const outer = figure.getBoundingClientRect();
        previous.className = "dialog-image-exiting";
        previous.setAttribute("aria-hidden", "true");
        Object.assign(previous.style, { left: bounds.left - outer.left + "px", top: bounds.top - outer.top + "px",
          width: bounds.width + "px", height: bounds.height + "px" });
        figure.append(previous);
        outgoing = previous;
        play(previous, [{ opacity }, { transform: `translateX(${-direction * 23}px)`, opacity: 0 }], 220,
          { fill: "both" });
        change = play(image, [{ opacity: .35, transform: `translateX(${direction * 24}px)` },
          { opacity: 1, transform: "none" }], 270);
        change.finished.then(() => { if (outgoing === previous) stopSwap(); }, () => {});
      }
      // The optimized card is already usable. Start the sharper candidate after the first paint.
      if (!mobile && source.srcset) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!image.isConnected || version !== captureVersion || !dialog.open) return;
          if (project.classList.contains("project-featured")) {
            image.sizes = "(max-width: 700px) 91vw, min(1090px, 91vw)";
            image.srcset = source.srcset;
          } else image.src = source.src;
        }));
      }
    }

    if (waitForImage && !image.complete) {
      image.decode().then(mount, () => {
        if (version === captureVersion) pendingDevice = figure.dataset.device;
      });
    } else mount();
    return image;
  }

  function open(project, from, direction = 0) {
    const source = project.querySelector(".project-fly img");
    const ratio = source.naturalWidth / source.naturalHeight || source.width / source.height;
    const box = from && paintedRect(source, ratio);
    const [link, repo] = project.querySelectorAll(".text-links a");
    if (!dialog.open) {
      origin = project;
      opener = from || project.querySelector("[data-project-inspect]");
    }
    current = project;
    clearFlight();
    closing = false;
    caseTemplate = project.querySelector("template[data-case]");
    caseNotes.hidden = !caseTemplate;
    caseNotes.open = false;
    if (caseBody.firstChild) caseBody.replaceChildren();
    const title = titleOf(project);
    dialog.querySelector("h2").textContent = title.textContent;
    fields.genre.textContent = project.querySelector(".genre").textContent;
    fields.credit.textContent = project.querySelector(".credit").textContent;
    fields.description.textContent = title.nextElementSibling.textContent;
    fields.goal.textContent = project.dataset.goal;
    fields.tech.textContent = project.dataset.tech || "";
    fields.tech.hidden = fields["tech-heading"].hidden = !project.dataset.tech;
    fields.link.textContent = link.querySelector(".link-slide").textContent;
    fields.link.href = link.href;
    fields.link.hidden = false;
    fields.repository.hidden = !repo;
    if (repo) fields.repository.href = repo.href;
    views.hidden = !project.dataset.mobile;
    for (const control of steps) control.setAttribute("aria-label",
      control.querySelector("span:not([aria-hidden])").textContent + " · " +
      titleOf(neighbor(project, Number(control.dataset.projectStep))).textContent);
    const image = selectCapture(project, "desktop", direction, Boolean(direction));
    if (!dialog.open) {
      root.dataset.overlay = "project";
      dialog.showModal();
    }
    sheet.scrollTop = 0;
    if (!from) return;
    const flight = transfer(source, box, paintedRect(image, ratio));
    const activeGhost = ghost;
    flight?.finished.then(async () => {
      if (!image.complete) {
        // Keep the already painted shared image in place while the larger candidate decodes.
        await Promise.race([image.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 140))]);
      }
      if (ghost === activeGhost) clearFlight();
    }, () => {});
  }

  function closeAnimated() {
    if (!dialog.open) return;
    closing = true;
    ++captureVersion;
    stopSwap();
    const source = current.querySelector(".project-fly img");
    const image = figure.querySelector("img");
    const ratio = source.naturalWidth / source.naturalHeight || source.width / source.height;
    const from = ghost?.getBoundingClientRect() || paintedRect(image, ratio);
    const shared = current === origin && figure.dataset.device === "desktop" && sheet.scrollTop < 16;
    const flight = shared && transfer(source, from, paintedRect(source, ratio), true);
    const closingGhost = ghost;
    if (!flight && !canAnimate()) {
      finishClose();
      return;
    }
    const exit = flight || play(sheet, [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(9px) scale(.985)" },
    ], 170, { fill: "both" });
    if (!flight) motion.push(exit);
    exit.finished.then(() => {
      if (ghost === closingGhost) finishClose();
    }, () => {});
  }

  function finishClose() {
    // Restore the collage in the same frame in which the dialog leaves the top layer.
    clearFlight();
    dialog.close();
    delete root.dataset.overlay;
  }

  function requestClose() {
    if (closing) return;
    closing = true;
    const depth = history.state?.yalvaneDetailDepth || 0;
    if (depth) history.go(-depth);
    else {
      const url = new URL(location.href);
      url.searchParams.delete(parameter);
      history.replaceState(history.state, "", url);
      closeAnimated();
    }
  }

  function step(offset) {
    if (!current || closing) return;
    const project = neighbor(current, offset);
    const url = new URL(location.href);
    url.searchParams.set(parameter, project.id);
    const depth = history.state?.yalvaneDetailDepth || 0;
    const state = { yalvaneDetailDepth: depth && depth + 1 };
    if (depth) history.pushState(state, "", url);
    else history.replaceState(state, "", url);
    open(project, undefined, offset);
  }

  for (const button of buttons) button.hidden = false;
  grid.dataset.projectViewer = "";
  grid.addEventListener("click", event => {
    const hit = event.target.closest("[data-project-inspect],.project-image");
    if (!hit || dialog.open || (hit.matches(".project-image") && root.hasAttribute("data-flight"))) return;
    const project = hit.closest(".project");
    const from = hit.matches("button") ? hit : project.querySelector("[data-project-inspect]");
    const url = new URL(location.href);
    url.searchParams.set(parameter, project.id);
    if (route()) history.replaceState({ yalvaneDetailDepth: history.state?.yalvaneDetailDepth || 0 }, "", url);
    else history.pushState({ yalvaneDetailDepth: 1 }, "", url);
    open(project, from);
    if (hit.hasAttribute("data-show-case") && !caseNotes.hidden) caseNotes.open = true;
  });
  dismiss.addEventListener("click", event => { event.preventDefault(); requestClose(); });
  caseNotes.addEventListener("toggle", () => {
    if (caseNotes.open && caseTemplate && !caseBody.firstChild) {
      caseBody.append(caseTemplate.content.cloneNode(true));
    }
  });
  views.addEventListener("click", event => {
    const device = event.target.closest("button")?.dataset.device;
    if (!device || device === pendingDevice || !current?.dataset.mobile || closing) return;
    if (device === figure.dataset.device) {
      ++captureVersion;
      pendingDevice = device;
      return;
    }
    clearFlight();
    selectCapture(current, device, device === "mobile" ? 1 : -1, true);
  });
  for (const control of steps) control.addEventListener("click", () => step(Number(control.dataset.projectStep)));
  dialog.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  dialog.addEventListener("cancel", event => { event.preventDefault(); requestClose(); });
  dialog.addEventListener("click", event => { if (event.target === dialog) requestClose(); });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    clearFlight();
    stopSwap();
    if (root.dataset.overlay === "project") delete root.dataset.overlay;
    closing = false;
    opener?.focus({ preventScroll: true });
    opener = current = origin = undefined;
    figure.replaceChildren();
  });
  window.addEventListener("popstate", () => {
    const project = route();
    if (project) {
      if (current !== project || !dialog.open || closing) {
        const direction = dialog.open ? Math.sign(projects.indexOf(project) - projects.indexOf(current)) : 0;
        open(project, undefined, direction);
      }
    } else closeAnimated();
  });
  const linked = route();
  if (linked) open(linked);
}
