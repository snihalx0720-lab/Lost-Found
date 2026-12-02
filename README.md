# Campus Lost and Found Management System

A responsive website built with HTML, CSS and JavaScript. No installation or build step.

## Run it in Visual Studio Code
1. Unzip the file.
2. In VS Code choose **File > Open Folder** and select `campus-lost-found`.
3. Install the **Live Server** extension (by Ritwick Dey) from the Extensions panel.
4. Right-click `index.html` and choose **Open with Live Server**.

Without the extension, double-click `index.html` to open it in any modern browser.

## Try the full flow
1. **Report an item** (you will be asked to sign in with a name, number and email).
2. Open **Admin**, PIN **1234**, and approve the report under **New reports**.
3. Sign out, sign in with a different email, open a found item and choose **This is mine**.
4. In **Admin > Claims**, compare the claim with the private detail and approve it.
5. In **Admin > Ready to return**, record the return. It appears in the **Return log**.

## Features
- Report lost or found items, with an optional photo
- Search by keyword, type, category, location and date range
- Claims with proof of ownership
- Admin review, claim verification, return records and CSV export
- Gen Z style interface: floating pill menu, sticker illustrations, banners, live ticker, card tilt, spring pop-ups and confetti
- Works on phone, tablet and desktop; animations switch off for people who prefer reduced motion

## Files
| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `css/styles.css` | Theme, layout, animations (the four colours are at the top) |
| `assets/items/` | Sticker illustrations, one per category (edit or replace the SVGs) |
| `assets/banner-*.svg` | Page and call-to-action banners |
| `js/data.js` | Sample data, categories, locations, admin PIN, saving |
| `js/ui.js` | Pop-ups, notifications, icons |
| `js/app.js` | Home, browse, report, claim, activity |
| `js/admin.js` | Admin dashboard |

## Limits of this demo
- Data is stored in the browser (localStorage), so it is not shared between computers.
- Sign-in and the admin PIN run in the browser and are **not secure**. Private details can be read by anyone who inspects the browser storage.
- For real campus use, add a server with a database and proper login (for example Node.js or PHP with MySQL).
- Fonts (Unbounded and Instrument Sans) load from Google Fonts; offline, a system font is used.
