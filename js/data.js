/* Data layer: everything is saved in the browser's localStorage.
   To connect a real server later, replace the functions in this file. */
const CATEGORIES = ["Electronics", "ID & cards", "Bags", "Keys", "Books & stationery", "Clothing", "Bottles", "Other"];
const LOCATIONS = ["Library", "Cafeteria", "Main block", "Computer lab", "Auditorium", "Sports ground", "Hostel", "Parking area", "Bus stop"];
const ADMIN_PIN = "1234"; // demo only, see README
const STORE_KEY = "campusLostFound.v1";

const pad = n => String(n).padStart(2, "0");
const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };

function seed() {
  const item = (n, type, title, category, location, ago, status, description, secret, extra = {}) => ({
    id: "LF-" + (1000 + n), type, title, category, location, date: daysAgo(ago), status, description, secret,
    colour: "", holding: type === "found" ? "Security desk, main block" : "", photo: "",
    owner: "sample@campus.edu", reporter: "Sample user", created: Date.now() - ago * 864e5 - n, ...extra
  });
  return {
    next: 1009,
    items: [
      item(1, "found", "Scientific calculator", "Electronics", "Computer lab", 1, "open", "Grey scientific calculator left on a desk near the window.", "Initials R.K. scratched inside the cover."),
      item(2, "lost", "Blue backpack", "Bags", "Cafeteria", 2, "open", "Navy blue backpack with two zip compartments.", "Contains a green notebook and a metal ruler."),
      item(3, "found", "Bunch of keys", "Keys", "Parking area", 3, "open", "Three keys on a ring with a keychain.", "Keychain is a small red cricket bat."),
      item(4, "found", "Steel water bottle", "Bottles", "Sports ground", 4, "open", "Silver steel bottle, about one litre.", "Mountain sticker on the base."),
      item(5, "lost", "Student ID card", "ID & cards", "Library", 5, "open", "College ID card in a clear holder.", "Holder also has a bus pass."),
      item(6, "found", "Black hoodie", "Clothing", "Auditorium", 8, "returned", "Plain black hoodie, medium size.", "Laundry tag marked H-214.", { returned: { to: "Sample student", on: daysAgo(6), by: "Admin", note: "ID checked" } }),
      item(7, "found", "Wireless earbuds", "Electronics", "Library", 0, "pending", "White earbuds in a charging case.", "Small crack on the lid."),
      item(8, "lost", "Data structures textbook", "Books & stationery", "Main block", 6, "open", "Textbook with a brown paper cover.", "Name written on page 25.")
    ],
    claims: []
  };
}

const Store = {
  data: null,
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && Array.isArray(saved.items) && Array.isArray(saved.claims)) return (this.data = saved);
    } catch (e) { /* unreadable storage: start fresh */ }
    this.data = seed();
    this.save();
    return this.data;
  },
  save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); return true; }
    catch (e) { return false; }
  },
  reset() { this.data = seed(); this.save(); },
  item(id) { return this.data.items.find(i => i.id === id); },
  claim(id) { return this.data.claims.find(c => c.id === id); },
  claimsFor(itemId) { return this.data.claims.filter(c => c.itemId === itemId); },
  nextId(prefix) { return prefix + "-" + this.data.next++; },

  addItem(fields) {
    const item = { ...fields, id: this.nextId("LF"), status: "pending", created: Date.now() };
    this.data.items.push(item);
    if (this.save()) return item;
    this.data.items.pop();
    return null;
  },
  addClaim(fields) {
    const claim = { ...fields, id: this.nextId("CL"), status: "pending", created: Date.now(), note: "" };
    this.data.claims.push(claim);
    if (this.save()) return claim;
    this.data.claims.pop();
    return null;
  },
  reviewItem(id, approve, note = "") {
    const item = this.item(id);
    if (!item || item.status !== "pending") return;
    item.status = approve ? "open" : "rejected";
    item.note = note;
    this.save();
  },
  decideClaim(id, approve, note = "") {
    const claim = this.claim(id), item = claim && this.item(claim.itemId);
    if (!item || claim.status !== "pending" || item.status !== "open") return;
    claim.status = approve ? "approved" : "rejected";
    claim.note = note;
    if (approve) {
      item.status = "claimed";
      this.claimsFor(item.id).filter(c => c.status === "pending").forEach(c => {
        c.status = "rejected"; c.note = "Another claim was verified for this item.";
      });
    }
    this.save();
  },
  cancelApproval(claimId) {
    const claim = this.claim(claimId), item = claim && this.item(claim.itemId);
    if (!item || claim.status !== "approved") return;
    claim.status = "rejected";
    claim.note = "Approval was cancelled before collection.";
    item.status = "open";
    this.save();
  },
  recordReturn(itemId, details) {
    const item = this.item(itemId);
    if (!item || !["open", "claimed"].includes(item.status)) return;
    item.status = "returned";
    item.returned = details;
    this.claimsFor(itemId).forEach(c => {
      if (c.status === "approved") c.status = "collected";
      else if (c.status === "pending") { c.status = "rejected"; c.note = "The item has already been returned."; }
    });
    this.save();
  },
  deleteItem(id) {
    this.data.items = this.data.items.filter(i => i.id !== id);
    this.data.claims = this.data.claims.filter(c => c.itemId !== id);
    this.save();
  }
};
