/* Shared interface helpers: pop-ups, messages, icons and formatting */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const niceDate = iso => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const STATUS = { pending: "Waiting for review", open: "Open", claimed: "Claim approved", returned: "Returned", rejected: "Not approved", approved: "Approved, ready to collect", collected: "Collected" };
const chip = (cls, text) => `<span class="chip ${cls}">${esc(text)}</span>`;

/* Illustrated stickers live in assets/items. Reporter photos replace them when present. */
const SLUG = { "Electronics": "electronics", "ID & cards": "id-card", "Bags": "bag", "Keys": "keys", "Books & stationery": "book", "Clothing": "hoodie", "Bottles": "bottle", "Other": "box" };
const illus = cat => `assets/items/${SLUG[cat] || "box"}.svg`;
const safePhoto = p => typeof p === "string" && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p);
const art = i => safePhoto(i.photo)
  ? `<span class="art ${i.type} has-photo"><img src="${i.photo}" alt="Photo of ${esc(i.title)}"></span>`
  : `<span class="art ${i.type}"><img src="${illus(i.category)}" alt="" loading="lazy"></span>`;

const modal = $("#modal");
let closeTimer;
function openModal(title, html) {
  clearTimeout(closeTimer);
  modal.classList.remove("closing");
  $("#modalTitle").textContent = title;
  const body = $(".modal-body", modal);
  body.innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  return body;
}
function closeModal() {
  if (!modal.open) return;
  modal.classList.add("closing");
  closeTimer = setTimeout(() => { modal.close(); modal.classList.remove("closing"); }, 180);
}
$(".close", modal).addEventListener("click", closeModal);
modal.addEventListener("cancel", e => { e.preventDefault(); closeModal(); });
modal.addEventListener("click", e => {
  if (e.target.closest("[data-close]")) return closeModal();
  // close on backdrop click, but never throw away a half-filled form
  if (e.target === modal && !$("form", modal)) closeModal();
});

function toast(message) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = message;
  $("#toasts").append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 350); }, 3500);
}

function successPopup(title, ref, text) {
  const body = openModal(title, `<div class="success">
    <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M19 33l9 9 18-19"/></svg>
    <p class="ref">${esc(ref)}</p><p>${esc(text)}</p>
    <div class="modal-actions"><a class="btn" href="#activity" data-close>View my activity</a><button class="btn btn-ghost" type="button" data-close>Done</button></div></div>`);
  confetti($(".success", body));
}

/* A small burst of confetti from the tick, drawn inside the pop-up */
function confetti(host) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "confetti";
  box.setAttribute("aria-hidden", "true");
  const colours = ["#4b3bff", "#0e0e10", "#dad7ff", "#ffffff"];
  for (let n = 0; n < 34; n++) {
    const bit = document.createElement("i");
    bit.style.cssText = `--x:${Math.round((Math.random() * 2 - 1) * 210)}px;--y:${Math.round(-30 - Math.random() * 90)}px;--r:${Math.round(Math.random() * 540 - 270)}deg;--t:${900 + Math.round(Math.random() * 700)}ms;background:${colours[n % 4]}`;
    box.append(bit);
  }
  host.append(box);
  setTimeout(() => box.remove(), 1800);
}

function confirmPopup(title, text, yesLabel, onYes) {
  const body = openModal(title, `<p>${esc(text)}</p><div class="modal-actions">
    <button class="btn btn-ghost" type="button" data-close>Cancel</button>
    <button class="btn btn-danger" type="button" data-yes>${esc(yesLabel)}</button></div>`);
  $("[data-yes]", body).addEventListener("click", () => { closeModal(); onYes(); });
}

/* Returns true when every required field is filled in correctly */
function validate(form) {
  let first = null;
  $$("input, select, textarea", form).forEach(f => {
    if (f.type === "text" || f.tagName === "TEXTAREA") f.value = f.value.trim();
    f.classList.remove("invalid");
    f.removeAttribute("aria-invalid");
    if (!f.checkValidity()) {
      void f.offsetWidth; // restart the shake animation
      f.classList.add("invalid");
      f.setAttribute("aria-invalid", "true");
      first = first || f;
    }
  });
  const error = $(".error", form);
  if (error) { error.hidden = !first; error.textContent = "Fill in or correct the highlighted fields."; }
  if (first) first.focus();
  return !first;
}

/* Button ripple effect */
document.addEventListener("pointerdown", e => {
  const b = e.target.closest(".btn");
  if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
  const s = document.createElement("span");
  s.className = "ripple";
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  b.append(s);
  setTimeout(() => s.remove(), 600);
});
