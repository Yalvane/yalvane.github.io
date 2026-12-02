const source = document.querySelector("#correo-estudio");
const copy = document.querySelector("[data-contact-copy]");
const status = document.querySelector(".contact-status");
let feedback;
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    clearTimeout(feedback);
    delete copy.dataset.copyState;
    delete status.dataset.copyState;
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(source.textContent.trim());
      copy.dataset.copyState = status.dataset.copyState = "success";
      status.textContent = copy.dataset.copySuccess;
      feedback = setTimeout(() => { delete copy.dataset.copyState; }, 2800);
    } catch {
      status.textContent = copy.dataset.copyFailure;
    }
  });
}

const brief = document.querySelector(".project-brief");
const topic = brief.querySelector("#brief-type");
const description = brief.querySelector("#brief-message");
const draft = brief.querySelector("[data-brief-email]");
const copyDraft = brief.querySelector("[data-copy-draft]");
const briefStatus = brief.querySelector(".brief-status");
const manual = brief.querySelector(".brief-manual");
const manualText = manual.querySelector("textarea");
const address = new URL(source.href);
const greeting = address.searchParams.get("subject");
const introduction = address.searchParams.get("body");

function getDraft() {
  const choice = topic.value ? " · " + topic.selectedOptions[0].textContent.trim() : "";
  return { subject: greeting + choice, message: description.value.trim() || introduction };
}

function draftText({ subject, message }) {
  return `${copyDraft.dataset.to}: ${address.pathname}\n${copyDraft.dataset.subject}: ${subject}\n\n${message}`;
}

function updateDraft() {
  const content = getDraft();
  draft.href = `mailto:${address.pathname}?subject=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.message)}`;
  if (!manual.hidden) manualText.value = draftText(content);
  briefStatus.textContent = "";
}

copyDraft.addEventListener("click", async () => {
  const text = draftText(getDraft());
  try {
    await navigator.clipboard.writeText(text);
    manual.hidden = true;
    briefStatus.textContent = copyDraft.dataset.success;
  } catch {
    manualText.value = text;
    manual.hidden = false;
    manualText.focus();
    manualText.select();
    briefStatus.textContent = copyDraft.dataset.manual;
  }
});

for (const link of document.querySelectorAll("[data-brief-topic]")) {
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    topic.value = link.dataset.briefTopic;
    brief.open = true;
    updateDraft();
  });
}

brief.hidden = false;
brief.addEventListener("input", updateDraft);
brief.addEventListener("change", updateDraft);
updateDraft();
