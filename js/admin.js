/* Administrator side: review reports, verify claims, record returns */
let adminTab = "reports";
let isAdmin = false;
try { isAdmin = sessionStorage.getItem("campusLostFound.admin") === "1"; } catch (e) { /* ignore */ }
function setAdmin(v) {
  isAdmin = v;
  try { sessionStorage.setItem("campusLostFound.admin", v ? "1" : "0"); } catch (e) { /* ignore */ }
}

const empty = t => `<div class="empty">${t}</div>`;
const btn = (action, id, label, cls = "") => `<button type="button" class="btn btn-sm ${cls}" data-action="${action}" data-id="${esc(id)}">${label}</button>`;

function renderAdmin() {
  const el = $("#admin");
  if (!isAdmin) {
    el.innerHTML = `<form class="panel form gate" novalidate><h1 class="full">Admin sign in</h1>
      <label class="full">Admin PIN<input type="password" name="pin" inputmode="numeric" required autocomplete="off"><small>Demo PIN: ${ADMIN_PIN}</small></label>
      <p class="error full" role="alert" hidden></p><button class="btn full" type="submit">Open dashboard</button></form>`;
    const form = $("form", el);
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!validate(form)) return;
      if (form.pin.value !== ADMIN_PIN) {
        $(".error", form).hidden = false;
        $(".error", form).textContent = "That PIN is incorrect. Try again.";
        return form.pin.select();
      }
      setAdmin(true); renderAdmin(); toast("Admin dashboard opened");
    });
    return;
  }
  const { items, claims } = Store.data;
  const pending = items.filter(i => i.status === "pending");
  const waiting = claims.filter(c => c.status === "pending");
  const ready = claims.filter(c => c.status === "approved");
  const returned = items.filter(i => i.status === "returned").sort((a, b) => b.returned.on.localeCompare(a.returned.on));
  const tabs = [["reports", "New reports", pending.length], ["claims", "Claims", waiting.length], ["handover", "Ready to return", ready.length], ["log", "Return log", returned.length], ["all", "All items", items.length]];

  const panels = {
    reports: () => `<div class="rows">${pending.map(i => `<article class="row"><div><h3>${esc(i.title)}</h3>
      <div class="chips">${chip(i.type, i.type)}${chip("", i.category)}</div>
      <p class="meta">${esc(i.id)}, ${esc(i.location)}, ${niceDate(i.date)}. Reported by ${esc(i.reporter)}</p><p>${esc(i.description)}</p></div>
      <div class="actions">${btn("view", i.id, "View details", "btn-ghost")}${btn("approve-report", i.id, "Approve report")}${btn("reject-report", i.id, "Reject report", "btn-danger")}</div></article>`).join("") || empty("No reports are waiting for review.")}</div>`,
    claims: () => `<div class="rows">${waiting.map(c => { const i = Store.item(c.itemId); return `<article class="row"><div>
      <h3>${esc(i.title)}</h3><span class="meta">${esc(c.id)} by ${esc(c.name)} (${esc(c.role)}, ${esc(c.number)}), ${esc(c.phone)}, ${esc(c.email)}</span>
      <div class="compare"><div><strong>Claimant says</strong>${esc(c.proof)}<p class="meta">Lost on ${niceDate(c.lostOn)}</p></div>
      <div><strong>Private detail on record</strong>${esc(i.secret)}<p class="meta">Found on ${niceDate(i.date)} at ${esc(i.location)}</p></div></div></div>
      <div class="actions">${btn("approve-claim", c.id, "Approve claim")}${btn("reject-claim", c.id, "Reject claim", "btn-danger")}</div></article>`; }).join("") || empty("No claims are waiting for verification.")}</div>`,
    handover: () => `<div class="rows">${ready.map(c => { const i = Store.item(c.itemId); return `<article class="row"><div><h3>${esc(i.title)}</h3>
      <span class="meta">${esc(c.id)}. Owner: ${esc(c.name)} (${esc(c.number)}), ${esc(c.phone)}</span><p>Held at: ${esc(i.holding || "not recorded")}</p></div>
      <div class="actions">${btn("return", i.id, "Record return")}${btn("cancel-claim", c.id, "Cancel approval", "btn-danger")}</div></article>`; }).join("") || empty("Nothing is waiting to be collected. Approved claims appear here.")}</div>`,
    log: () => returned.length ? `<p>${btn("export", "", "Download return log (CSV)", "btn-ghost")}</p><div class="table-wrap"><table><thead><tr><th>Reference</th><th>Item</th><th>Returned to</th><th>Date</th><th>Recorded by</th><th>Note</th></tr></thead><tbody>${returned.map(i => `<tr><td>${esc(i.id)}</td><td>${esc(i.title)}</td><td>${esc(i.returned.to)}</td><td>${niceDate(i.returned.on)}</td><td>${esc(i.returned.by)}</td><td>${esc(i.returned.note)}</td></tr>`).join("")}</tbody></table></div>` : empty("No returns recorded yet."),
    all: () => `<div class="table-wrap"><table><thead><tr><th>Reference</th><th>Item</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead><tbody>${[...items].reverse().map(i => `<tr><td>${esc(i.id)}</td><td>${esc(i.title)}</td><td>${chip(i.type, i.type)}</td><td>${chip(i.status, STATUS[i.status])}</td><td><div class="actions">${btn("view", i.id, "View", "btn-ghost")}${i.status === "open" ? btn("return", i.id, "Record return", "btn-ghost") : ""}${btn("delete", i.id, "Delete", "btn-danger")}</div></td></tr>`).join("")}</tbody></table></div>`
  };

  el.innerHTML = `<div class="admin-head page-banner"><h1>Admin dashboard</h1><div class="actions">${btn("reset", "", "Reset demo data", "btn-ghost")}${btn("logout", "", "Sign out of admin", "btn-ghost")}</div></div>
    <div class="tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" aria-selected="${t[0] === adminTab}" data-tab="${t[0]}">${t[1]} (${t[2]})</button>`).join("")}</div>
    <div role="tabpanel">${panels[adminTab]()}</div>`;
}

function refreshAdmin(message) { renderAdmin(); updateBadge(); if (message) toast(message); }

function notePopup(title, label, buttonText, required, onSave) {
  const body = openModal(title, `<form class="form" novalidate><label class="full">${label}<textarea name="note" rows="3" maxlength="300" ${required ? "required" : ""}></textarea></label>
    <p class="error full" role="alert" hidden></p><div class="modal-actions full"><button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn" type="submit">${buttonText}</button></div></form>`);
  const form = $("form", body);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validate(form)) return;
    closeModal();
    onSave(form.note.value);
  });
}

function returnPopup(id) {
  const i = Store.item(id);
  const claim = Store.claimsFor(id).find(c => c.status === "approved");
  const body = openModal("Record return: " + i.title, `<form class="form" novalidate>
    <label class="full">Returned to<input type="text" name="to" required maxlength="60" value="${esc(claim ? claim.name : "")}"></label>
    <label>Return date<input type="date" name="on" required min="${esc(i.date)}" max="${isoDate()}" value="${isoDate()}"></label>
    <label>Recorded by<input type="text" name="by" required maxlength="50"></label>
    <label class="full">Note (optional)<input type="text" name="note" maxlength="200"></label>
    <label class="check full"><input type="checkbox" name="checked" required> I checked the person's college ID and ownership</label>
    <p class="error full" role="alert" hidden></p>
    <div class="modal-actions full"><button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn" type="submit">Record return</button></div></form>`);
  const form = $("form", body);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validate(form)) return;
    const { checked, ...details } = Object.fromEntries(new FormData(form));
    Store.recordReturn(id, details);
    closeModal();
    refreshAdmin("Return recorded");
  });
}

function adminView(id) {
  const i = Store.item(id);
  openModal(i.title, `${art(i)}<dl class="facts"><dt>Reference</dt><dd>${esc(i.id)}</dd><dt>Status</dt><dd>${STATUS[i.status]}</dd>
    <dt>Type</dt><dd>${i.type}</dd><dt>Category</dt><dd>${esc(i.category)}</dd><dt>Location</dt><dd>${esc(i.location)}</dd><dt>Date</dt><dd>${niceDate(i.date)}</dd>
    <dt>Reporter</dt><dd>${esc(i.reporter)}<br>${esc(i.owner)}</dd><dt>Description</dt><dd>${esc(i.description)}</dd>
    <dt>Private detail</dt><dd>${esc(i.secret)}</dd>${i.holding ? `<dt>Held at</dt><dd>${esc(i.holding)}</dd>` : ""}</dl>`);
}

function exportCsv() {
  // a leading apostrophe stops spreadsheet apps running text as a formula
  const cell = v => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["Reference", "Item", "Returned to", "Date", "Recorded by", "Note"],
    ...Store.data.items.filter(i => i.status === "returned").map(i => [i.id, i.title, i.returned.to, i.returned.on, i.returned.by, i.returned.note])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = "return-log.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$("#admin").addEventListener("click", e => {
  const tab = e.target.closest("[data-tab]");
  if (tab) { adminTab = tab.dataset.tab; return renderAdmin(); }
  const b = e.target.closest("[data-action]");
  if (!b || !isAdmin) return;
  const id = b.dataset.id;
  ({
    view: () => adminView(id),
    "approve-report": () => { Store.reviewItem(id, true); refreshAdmin("Report approved and listed"); },
    "reject-report": () => notePopup("Reject report", "Reason shown to the reporter", "Reject report", true, n => { Store.reviewItem(id, false, n); refreshAdmin("Report rejected"); }),
    "approve-claim": () => notePopup("Approve claim", "Note to the claimant (optional)", "Approve claim", false, n => { Store.decideClaim(id, true, n); refreshAdmin("Claim approved"); }),
    "reject-claim": () => notePopup("Reject claim", "Reason shown to the claimant", "Reject claim", true, n => { Store.decideClaim(id, false, n); refreshAdmin("Claim rejected"); }),
    "cancel-claim": () => confirmPopup("Cancel approval", "The item will be listed as open again.", "Cancel approval", () => { Store.cancelApproval(id); refreshAdmin("Approval cancelled"); }),
    return: () => returnPopup(id),
    delete: () => confirmPopup("Delete item", `Delete ${id} and its claims? This cannot be undone.`, "Delete item", () => { Store.deleteItem(id); refreshAdmin("Item deleted"); }),
    reset: () => confirmPopup("Reset demo data", "All reports and claims will be replaced with the sample data.", "Reset data", () => { Store.reset(); refreshAdmin("Demo data restored"); }),
    export: exportCsv,
    logout: () => { setAdmin(false); renderAdmin(); toast("Signed out of admin"); }
  })[b.dataset.action]?.();
});
