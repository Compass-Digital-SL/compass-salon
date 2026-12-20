# Project handover: HINDSIGHT (compass-salon)

Fictional brand built by Compass Digital as a showcase page. Pushed straight to `main`; Vercel (team NUVIRA) deploys each push.

## Replace before a real launch
- Contacts: `script.js` CONFIG (currently Compass Digital's own WhatsApp, email, phone and area).
- Brand name and wordmark: `index.html` (title, meta, JSON-LD, header, hero, footer), `src/scene.js` label, `assets/og.jpg`, `assets/favicon.svg`.
- Chapter photos: `script.js` PHOTOS and the six `.trip` figures in `index.html` (Unsplash stock, not a real salon).
- Services and times: the six foils in `index.html` (sample data, no prices).
- Stylist names Nadee, Ravin, Imaan: `index.html` booking form (sample names).
- Past work gallery: eight photos in `.tucked` in `index.html` (stock photos, not clients).
- Canonical and OG URLs if a custom domain is added.

## How it works
- `script.js` adds `is-3d` to `<html>` only when WebGL works and reduced motion is off, then loads `assets/js/scene.js`. The start call is the last line of `script.js`.
- Scroll progress: each `.ch` is 140svh in 3D mode (the last 240svh), so progress t = scroll / (1.4 x viewport height), 0 to 7.
- The booking form only builds a message; the visitor sends it on WhatsApp or by email. Nothing is booked or paid.
