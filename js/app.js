/* Student and staff side: navigation, browsing, reporting, claiming */
Store.load();
const USER_KEY = "campusLostFound.user";
let user = null;
try { user = JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) { user = null; }

const PUBLIC = ["open", "claimed", "returned"];
const publicItems = () => Store.data.items.filter(i => PUBLIC.includes(i.status));

/* ---------- Sign in ---------- */
function setUser(u) {
  user = u;
  try { u ? localStorage.setItem(USER_KEY, JSON.stringify(u)) : localStorage.removeItem(USER_KEY); } catch (e) { /* ignore */ }
  $("#userBtn").textContent = u ? u.name.split(" ")[0] + " (sign out)" : "Sign in";
}
function signIn(then) {
  const body = openModal("Sign in", `<form class="form" novalidate>
    <p class="full">Tell us who you are so you can track your reports and claims.</p>
    <label class="full">Full name<input type="text" name="name" required maxlength="50" autocomplete="name"></label>
    <label>I am a<select name="role"><option>Student</option><option>Staff</option></select></label>
    <label>Roll or staff number<input type="text" name="number" required maxlength="20"></label>
    <label class="full">College email<input type="email" name="email" required maxlength="80" autocomplete="email"></label>
    <p class="error full" role="alert" hidden></p>
    <div class="modal-actions full"><button class="btn" type="submit">Sign in</button></div></form>`);
  const form = $("form", body);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validate(form)) return;
    const u = Object.fromEntries(new FormData(form));
    u.email = u.email.trim().toLowerCase();
    setUser(u);
    closeModal();
    toast(`Signed in as ${u.name}`);
    route();
    if (then) setTimeout(then, 220);
  });
}
$("#userBtn").addEventListener("click", () => {
  closeMenu();
  if (!user) return signIn();
  setUser(null);
  toast("Signed out");
  route();
});

/* ---------- Cards and item pop-up ---------- */
function card(i, n) {
  return `<button type="button" class="card" data-item="${esc(i.id)}" style="--i:${Math.min(n, 8)}">
    ${art(i)}<span class="card-body">
    <span class="chips">${chip(i.type, i.type === "lost" ? "Lost" : "Found")}${i.status !== "open" ? chip(i.status, STATUS[i.status]) : ""}</span>
    <h3>${esc(i.title)}</h3>
    <span class="meta">${esc(i.location)}</span><span class="meta">${niceDate(i.date)}</span></span></button>`;
}
function renderCards(el, list, emptyHtml) {
  el.innerHTML = list.length ? list.map(card).join("") : `<div class="empty">${emptyHtml}</div>`;
}
document.addEventListener("animationend", e => { if (e.target.classList.contains("card")) e.target.classList.add("settled"); });
document.addEventListener("click", e => {
  const el = e.target.closest("[data-item]");
  if (el) showItem(el.dataset.item);
});

function showItem(id) {
  const i = Store.item(id);
  if (!i) return;
  const mine = user && i.owner === user.email;
  const myClaim = user && Store.claimsFor(id).find(c => c.email === user.email && c.status !== "rejected");
  let action = "";
  if (i.status === "returned") action = `<p>This item has been returned.</p>`;
  else if (i.status === "claimed") action = `<p>A claim has been approved. The item is waiting to be collected.</p>`;
  else if (i.status !== "open") action = `<p>This report is ${STATUS[i.status].toLowerCase()}.</p>`;
  else if (mine) action = `<p>You reported this item.</p>`;
  else if (myClaim) action = `<p>You already sent claim ${esc(myClaim.id)}. Track it under My activity.</p>`;
  else if (i.type === "found") action = `<div class="modal-actions"><button class="btn" type="button" data-claim>This is mine</button></div>`;
  else action = `<p>Found it? Send a found report so the administrator can match the two.</p><div class="modal-actions"><button class="btn" type="button" data-found>I found this</button></div>`;

  const body = openModal(i.title, `${art(i)}
    <div class="chips">${chip(i.type, i.type === "lost" ? "Lost" : "Found")}${chip(i.status, STATUS[i.status])}</div>
    <dl class="facts"><dt>Reference</dt><dd>${esc(i.id)}</dd><dt>Category</dt><dd>${esc(i.category)}</dd>
    <dt>Location</dt><dd>${esc(i.location)}</dd><dt>Date ${i.type}</dt><dd>${niceDate(i.date)}</dd>
    ${i.colour ? `<dt>Colour</dt><dd>${esc(i.colour)}</dd>` : ""}</dl>
    <p>${esc(i.description)}</p>${action}`);

  $("[data-claim]", body)?.addEventListener("click", () => user ? claimForm(id) : signIn(() => claimForm(id)));
  $("[data-found]", body)?.addEventListener("click", () => {
    closeModal();
    location.hash = "#report/found";
    const f = $("#reportForm");
    f.title.value = i.title;
    f.category.value = i.category;
    f.description.value = `Possible match for lost report ${i.id}. `;
  });
}

function claimForm(id) {
  const i = Store.item(id);
  if (!i || i.status !== "open") return;
  if (i.owner === user.email || Store.claimsFor(id).some(c => c.email === user.email && c.status !== "rejected")) return showItem(id);
  const body = openModal("Claim: " + i.title, `<form class="form" novalidate>
    <label class="full">How can you prove it is yours?<textarea name="proof" rows="4" required minlength="15" maxlength="500" placeholder="Marks, contents, serial number or anything not shown in the listing"></textarea><small>At least 15 characters.</small></label>
    <label>When did you lose it?<input type="date" name="lostOn" required max="${isoDate()}"></label>
    <label>Phone number<input type="tel" name="phone" required pattern="[0-9+ ]{10,15}" maxlength="15" placeholder="10-digit number"></label>
    <p class="error full" role="alert" hidden></p>
    <div class="modal-actions full"><button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn" type="submit">Send claim</button></div></form>`);
  const form = $("form", body);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validate(form)) return;
    const claim = Store.addClaim({ ...Object.fromEntries(new FormData(form)), itemId: id, name: user.name, role: user.role, number: user.number, email: user.email });
    if (!claim) return toast("Could not save. Browser storage is full or blocked.");
    successPopup("Claim sent", claim.id, "An administrator will compare your details with the item. Check My activity for the decision.");
    route();
  });
}

/* ---------- Home ---------- */
function countUp(el, target) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return (el.textContent = target);
  const start = performance.now();
  const tick = now => {
    const p = Math.min((now - start) / 900, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function renderHome() {
  const list = publicItems().sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  const open = list.filter(i => i.status !== "returned");
  const stats = [
    ["Open lost reports", open.filter(i => i.type === "lost").length],
    ["Found items listed", open.filter(i => i.type === "found").length],
    ["Items returned", list.length - open.length],
    ["Claims in review", Store.data.claims.filter(c => c.status === "pending").length]
  ];
  $("#homeStats").innerHTML = stats.map(s => `<div><dt>${s[0]}</dt><dd>0</dd></div>`).join("");
  $$("#homeStats dd").forEach((el, n) => countUp(el, stats[n][1]));
  renderCards($("#recentGrid"), open.slice(0, 4), `No items listed yet. <a href="#report">Report the first one</a>.`);
  const t = open.find(i => i.type === "found" && i.status === "open");
  $("#heroTag").innerHTML = t
    ? `<button type="button" class="ticket" data-item="${esc(t.id)}">${art(t)}<span class="ticket-text"><strong>${esc(t.title)}</strong><small>Found at ${esc(t.location)}. Is it yours?</small></span></button>`
    : `<a class="ticket" href="#report/found"><span class="ticket-text"><strong>Found something?</strong><small>Report it so the owner can claim it.</small></span></a>`;
  renderTicker(open);
}
/* Scrolling banner of the latest listings. It repeats the list so the loop has no gap. */
function renderTicker(list) {
  const el = $("#marquee");
  if (!list.length) return (el.innerHTML = "");
  const spark = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11z"/></svg>`;
  const one = list.map(i => `<span class="tick">${art(i)}<em class="is-${i.type}">${i.type === "lost" ? "Lost" : "Found"}</em>${esc(i.title)} at ${esc(i.location)}${spark}</span>`).join("");
  const half = one.repeat(Math.max(1, Math.ceil(8 / list.length)));
  el.innerHTML = `<div style="display:flex">${half}</div><div style="display:flex">${half}</div>`;
}
function renderCategories() {
  $("#cats").innerHTML = CATEGORIES.map(c => `<a class="cat" href="#browse" data-cat="${esc(c)}"><img src="${illus(c)}" alt=""><span>${esc(c)}</span></a>`).join("");
}
document.addEventListener("click", e => {
  const c = e.target.closest("[data-cat]");
  if (!c) return;
  e.preventDefault();
  filters.reset();
  filters.category.value = c.dataset.cat;
  if (location.hash === "#browse") renderBrowse(); else location.hash = "#browse";
});
$("#heroSearch").addEventListener("submit", e => {
  e.preventDefault();
  filters.reset();
  setTimeout(() => { filters.q.value = $("#heroQ").value; location.hash = "#browse"; renderBrowse(); });
});

/* ---------- Browse ---------- */
const filters = $("#filters");
function renderBrowse() {
  const f = Object.fromEntries(new FormData(filters));
  const words = (f.q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const list = publicItems().filter(i => {
    const text = [i.id, i.title, i.description, i.category, i.location, i.colour].join(" ").toLowerCase();
    return words.every(w => text.includes(w))
      && (!f.type || i.type === f.type) && (!f.category || i.category === f.category) && (!f.location || i.location === f.location)
      && (!f.from || i.date >= f.from) && (!f.to || i.date <= f.to)
      && (f.returned || i.status !== "returned");
  });
  list.sort((a, b) => f.sort === "az" ? a.title.localeCompare(b.title)
    : (f.sort === "old" ? 1 : -1) * (a.date.localeCompare(b.date) || a.created - b.created));
  const badRange = f.from && f.to && f.from > f.to;
  $("#resultCount").textContent = badRange ? "The From date is after the To date. Swap them to see results." : `${list.length} ${list.length === 1 ? "item" : "items"} found`;
  renderCards($("#browseGrid"), list, `No items match these filters. Clear a filter, or <a href="#report/lost">report your lost item</a>.`);
}
filters.addEventListener("input", renderBrowse);
filters.addEventListener("submit", e => e.preventDefault());
filters.addEventListener("reset", () => setTimeout(renderBrowse));

/* ---------- Report ---------- */
const reportForm = $("#reportForm");
let photoData = "", photoBusy = false;
function syncReportType() {
  const found = reportForm.type.value === "found";
  $('[data-text="location"]').textContent = found ? "Where did you find it?" : "Where did you last see it?";
  $('[data-text="date"]').textContent = found ? "Date found" : "Date lost";
  $("[data-found-only]").hidden = !found;
  reportForm.holding.required = found;
}
function clearPhoto() {
  photoData = "";
  reportForm.photo.value = "";
  $("#photoPreview").hidden = true;
}
$$('input[name="type"]', reportForm).forEach(r => r.addEventListener("change", syncReportType));
$("#removePhoto").addEventListener("click", clearPhoto);
reportForm.photo.addEventListener("change", () => {
  const file = reportForm.photo.files[0];
  if (!file) return clearPhoto();
  photoBusy = true;
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { // shrink the photo so it fits in browser storage
    const scale = Math.min(1, 700 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    photoData = c.toDataURL("image/jpeg", .72);
    $("#photoPreview img").src = photoData;
    $("#photoPreview").hidden = false;
    photoBusy = false;
    URL.revokeObjectURL(url);
  };
  img.onerror = () => { photoBusy = false; clearPhoto(); URL.revokeObjectURL(url); toast("That file could not be read. Choose a JPG or PNG photo."); };
  img.src = url;
});
function submitReport() {
  if (!validate(reportForm)) return;
  if (photoBusy) return toast("The photo is still loading. Try again in a moment.");
  const data = Object.fromEntries(new FormData(reportForm));
  delete data.photo;
  if (data.type === "lost") data.holding = "";
  const item = Store.addItem({ ...data, photo: photoData, owner: user.email, reporter: `${user.name} (${user.role}, ${user.number})` });
  if (!item) return toast("Could not save. Browser storage is full. Try again without a photo.");
  reportForm.reset(); clearPhoto(); syncReportType();
  successPopup("Report sent", item.id, "It will appear in the listings once an administrator approves it.");
  updateBadge();
}
reportForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!validate(reportForm)) return;
  user ? submitReport() : signIn(submitReport);
});

/* ---------- My activity ---------- */
function renderActivity() {
  const el = $("#activity");
  if (!user) {
    el.innerHTML = `<div class="empty"><p>Sign in to see your reports and claims.</p><button class="btn" type="button" id="actSignIn">Sign in</button></div>`;
    $("#actSignIn").addEventListener("click", () => signIn());
    return;
  }
  const reports = Store.data.items.filter(i => i.owner === user.email).reverse();
  const claims = Store.data.claims.filter(c => c.email === user.email).reverse();
  el.innerHTML = `<h2>My claims</h2><div class="rows">${claims.map(c => {
    const i = Store.item(c.itemId);
    return `<article class="row"><div><h3>${esc(i.title)}</h3><span class="meta">${esc(c.id)} for ${esc(i.id)}</span>
      ${c.status === "approved" ? `<p>Collect it from: <strong>${esc(i.holding || "the administration office")}</strong>. Bring your college ID.</p>` : ""}
      ${c.note ? `<p>Admin note: ${esc(c.note)}</p>` : ""}</div><div class="actions">${chip(c.status, STATUS[c.status])}<button class="btn btn-ghost btn-sm" type="button" data-item="${esc(i.id)}">View item</button></div></article>`;
  }).join("") || `<div class="empty">No claims yet. <a href="#browse">Browse found items</a>.</div>`}</div>
  <h2>My reports</h2><div class="rows">${reports.map(i => `<article class="row"><div><h3>${esc(i.title)}</h3>
    <span class="meta">${esc(i.id)}, ${i.type} at ${esc(i.location)} on ${niceDate(i.date)}</span>${i.note ? `<p>Admin note: ${esc(i.note)}</p>` : ""}</div>
    <div class="actions">${chip(i.status, STATUS[i.status])}<button class="btn btn-ghost btn-sm" type="button" data-item="${esc(i.id)}">View item</button></div></article>`).join("") || `<div class="empty">No reports yet. <a href="#report">Report an item</a>.</div>`}</div>`;
}

/* ---------- Pointer effects: card tilt and hero parallax (mouse only) ---------- */
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const collage = $("#collage");
  document.addEventListener("pointermove", e => {
    const c = e.target.closest(".card.settled");
    if (c) {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 7 + "deg");
      c.style.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 7 + "deg");
    }
    collage.style.setProperty("--mx", (e.clientX / innerWidth - .5) * 2);
    collage.style.setProperty("--my", (e.clientY / innerHeight - .5) * 2);
  });
  document.addEventListener("pointerout", e => {
    const c = e.target.closest(".card");
    if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); }
  });
}

/* ---------- Navigation ---------- */
const menuBtn = $("#menuBtn"), nav = $("#nav");
function closeMenu() { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
menuBtn.addEventListener("click", () => menuBtn.setAttribute("aria-expanded", nav.classList.toggle("open")));
nav.addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
addEventListener("scroll", () => $(".topbar").classList.toggle("scrolled", scrollY > 8), { passive: true });

function updateBadge() {
  const n = Store.data.items.filter(i => i.status === "pending").length + Store.data.claims.filter(c => c.status === "pending").length;
  $("#adminBadge").hidden = !n;
  $("#adminBadge").textContent = n;
}
let currentView = "";
function route() {
  let [view, arg] = location.hash.slice(1).split("/");
  if (view === "main") return;
  if (!$(`[data-view="${view}"]`)) view = "home";
  $$(".view").forEach(v => (v.hidden = v.dataset.view !== view));
  $$("[data-nav]").forEach(a => {
    const on = a.dataset.nav === view;
    a.classList.toggle("active", on);
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  if (view === "report" && (arg === "lost" || arg === "found")) { reportForm.type.value = arg; syncReportType(); }
  ({ home: renderHome, browse: renderBrowse, activity: renderActivity, admin: () => renderAdmin() })[view]?.();
  updateBadge();
  if (view !== currentView) scrollTo({ top: 0, behavior: "instant" });
  currentView = view;
}

function showHelp() {
  openModal("Welcome to Lost & Found", `<p><strong>Lost something?</strong> Search the listings first, then report it.</p>
    <p><strong>Found something?</strong> Report it and hand it to a campus desk.</p>
    <p><strong>See your item?</strong> Open it and choose “This is mine”. An administrator verifies every claim.</p>
    <p><strong>Administrator?</strong> Open Admin and enter the demo PIN <strong>${ADMIN_PIN}</strong>.</p>
    <div class="modal-actions"><button class="btn" type="button" data-close>Get started</button></div>`);
}
$("#helpBtn").addEventListener("click", showHelp);

function init() {
  $$("[data-options]").forEach(s => {
    const list = s.dataset.options === "categories" ? CATEGORIES : LOCATIONS;
    s.innerHTML = `<option value="">${s.dataset.all}</option>` + list.map(o => `<option>${esc(o)}</option>`).join("");
  });
  renderCategories();
  reportForm.date.max = isoDate();
  setUser(user);
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .2 });
    $$(".reveal").forEach(el => io.observe(el));
  }
  addEventListener("hashchange", route);
  route();
  try {
    if (!localStorage.getItem("campusLostFound.welcomed")) {
      setTimeout(() => { if (!modal.open) showHelp(); localStorage.setItem("campusLostFound.welcomed", "1"); }, 900);
    }
  } catch (e) { /* ignore */ }
}
document.addEventListener("DOMContentLoaded", init);
