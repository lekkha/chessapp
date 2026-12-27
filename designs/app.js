// Behaviour needed to show the design working. Nothing here sends or stores a message.
(() => {
  const $ = (selector) => document.querySelector(selector);
  const sidebar = $(".sidebar"), main = $(".main"), menu = $("[data-menu]");

  // D5: drawer below 900px
  if (sidebar && menu) {
    const narrow = matchMedia("(max-width: 56.24em)");
    let backdrop = null;
    const close = ({ returnFocus = true } = {}) => {
      sidebar.classList.remove("is-open");
      menu.setAttribute("aria-expanded", "false");
      backdrop?.remove();
      backdrop = null;
      main.inert = false;
      sidebar.inert = narrow.matches;
      if (returnFocus && narrow.matches) menu.focus();
    };
    const open = () => {
      sidebar.inert = false;
      sidebar.classList.add("is-open");
      menu.setAttribute("aria-expanded", "true");
      backdrop = document.createElement("div");
      backdrop.className = "backdrop";
      backdrop.addEventListener("click", () => close());
      document.body.append(backdrop);
      main.inert = true; // keeps keyboard focus inside the drawer
      $("[data-close]").focus();
    };
    menu.addEventListener("click", open);
    $("[data-close]").addEventListener("click", () => close());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("is-open")) close();
    });
    narrow.addEventListener("change", () => close({ returnFocus: false }));
    close({ returnFocus: false });
  }

  // P3: no microphone button where the browser has no speech recognition
  if (!("SpeechRecognition" in window || "webkitSpeechRecognition" in window)) {
    document.querySelectorAll("[data-mic]").forEach((button) => (button.hidden = true));
  }

  let timer;
  const toast = (text) => {
    $(".toast")?.remove();
    clearTimeout(timer);
    const box = document.createElement("div");
    box.className = "toast";
    box.setAttribute("role", "status");
    box.textContent = text;
    document.body.append(box);
    timer = setTimeout(() => box.remove(), 3500);
  };
  document.addEventListener("click", (event) => {
    const control = event.target.closest("[data-preview]");
    if (!control) return;
    event.preventDefault();
    toast(control.dataset.preview);
  });

  const form = $("form.composer[data-live]");
  if (!form) return;
  const box = form.querySelector("textarea"), send = form.querySelector("[type=submit]");
  const field = form.querySelector(".field"), alert = form.querySelector(".alert");
  const hint = form.querySelector("[data-hint]");
  const update = () => {
    const isEmpty = !box.value.trim();
    send.disabled = isEmpty;
    if (hint) hint.hidden = !isEmpty;
    if (!isEmpty) {
      alert.hidden = true;
      field.classList.remove("is-error");
    }
  };
  box.addEventListener("input", update);
  box.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (box.value.trim()) return form.requestSubmit();
    alert.hidden = false;
    field.classList.add("is-error");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    toast("Design preview: messages are not sent.");
  });
  document.querySelectorAll("[data-fill]").forEach((button) =>
    button.addEventListener("click", () => {
      box.value = button.dataset.fill;
      update();
      box.focus();
    })
  );
  update();
})();
