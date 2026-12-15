# Système Coiffure

> Pick a haircut that suits your face, preview it, and send a clear brief straight to your barber.

**Status:** live at **[systeme-coiffure.vercel.app](https://systeme-coiffure.vercel.app)** (v0.6): an on-device face scan that finds your face shape, drawn haircut suggestions by face shape and hair type, and a shareable Barber Card. Chair booking exists in the engine (`BarbershopService`) but has no server yet, so it is not on the site. Photo-real AI previews of a cut on your own face and WhatsApp are not built. **Feasibility rating:** 3/10 as a new idea — previews are crowded; the barber workflow is the differentiator.
**Idea:** #05 in the owner's ideas backlog. **Author:** Oussama Elhadji (`@Bosaj`) <oussousselhadji@gmail.com>.

---

## Problem

Clients cannot explain the haircut they want, and barbers guess. Photos from the internet do not match the client's face or hair type.

## Why build it (gap analysis)

Many apps already generate hairstyle previews. The unmet part is the client-barber loop: a saved haircut profile, a structured brief (clipper guard numbers, length on top, fade height), and a barber-side view.

## Prior art & open bases to fork

- [google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe) — Face Landmarker for face-shape measurements.
- [huggingface/diffusers](https://github.com/huggingface/diffusers) — Inpainting pipelines for hairstyle previews.

## Proposed architecture

1. Face analysis: landmarks give face shape and proportions; the user states hair type.
2. Recommender: rules from barber knowledge map face shape + hair type to suitable cuts.
3. Preview: hair-region inpainting on the user photo (clearly labelled as an approximation).
4. Brief + barber view: a shareable card with measurements and reference images; barbers keep each client's history.

## Tech stack (proposed)

- React web app (mobile first)
- MediaPipe Face Landmarker (in browser)
- Diffusion inpainting API
- Supabase for barbers and client profiles

## Roadmap

- v0.1 — Face-shape analysis + rule-based recommendations.
- v0.2 — Structured haircut brief and share link.
- v0.3 — AI preview on the user photo.
- v0.4 — Barber dashboard with client history.

---

## For LLM agents & contributors continuing this project

The engine and the public web page exist (see "Use it" below). If you are an AI agent asked to "continue developing", read this section first.

- Validate with 5 barbers in Oujda before building the preview: the brief alone may be the product.
- Photos are biometric data: process in the browser where possible and never keep them without consent.

**Ground rules:** keep this README in sync with reality as you build; prefer forking/reusing the bases above over greenfield code; write tests for anything correctness-critical; never commit secrets (see `.gitignore`); follow Conventional Commits (see `CONTRIBUTING.md`).

## Use it

Open **https://systeme-coiffure.vercel.app** (Arabic, French, Darija or English; Arabic is right to left, and the browser remembers the choice):

1. Scan your face with the camera or a photo, tap your face shape in the drawn picker, or measure four widths and lengths in cm and let `analyzeFaceShape` find it. Choose hair texture and density.
2. Tap a suggested cut; it fills the Barber Card (guards, fade height, length on top, neckline). Adjust anything and add your name, beard blend and notes.
3. Copy or share the link, or print the card. The card is stored inside the link (`#card=…`, base64url JSON), so nothing goes to a server. Opening the link shows the barber a clean card.

### Face scan

"Scan my face" uses Google's open MediaPipe Face Landmarker (Apache 2.0, served from this site, `web/vendor/mediapipe` and `web/models`) on the camera or on a photo you pick. It measures the forehead, cheekbones, jaw and face length from the face mesh, draws those lines on the picture, and passes them to `analyzeFaceShape`. The picture stays in the browser and is never uploaded or kept. Mesh measurements are scaled so MediaPipe's own canonical face reads as a typical oval (`MESH_CALIBRATION` in `src/index.mjs`): this is a calibration to one reference face, not to a dataset, so the page calls the result an estimate you can change. A turned head is rejected, because it narrows one side of the face.

The face-shape icons and haircut pictures are simple drawings made for this project (`web/drawings.js`), so no photos need a licence. The logo and icons are `web/logo.svg`, `favicon.svg`, `favicon.ico` and the PNGs, with `manifest.webmanifest` so the site can be added to a phone's home screen.

## Getting started

```bash
npm test          # engine + web tests
npm run build     # repository build check
npm run site      # builds the static site into dist/ (what Vercel serves)
```

Preview locally: `npm run site && npx serve dist`.

### Implemented Modules (`src/index.mjs` & `web/index.html`)
- `analyzeFaceShape` & `recommendHaircuts` — Landmark face-shape geometry classifier (`oval`, `round`, `square`, `heart`, `diamond`, `oblong`) + texture/density catalog recommender.
- `createBarberCardBrief` & `decodeBarberCardShareToken` — Shareable structured Barber Card brief specifying exact clipper guards, fade height, top length mm, and neckline.
- `BarbershopService` & `LOCALIZATION` — Conflict-free chair reservation engine with Arabic (`ar`) / French / Moroccan Darija (`ary`) / English labels and client visit history dashboard store.

## 📄 License
**Proprietary & Commercial Software License** — All Rights Reserved © 2026 Oussama Elhadji (`@Bosaj`) <[oussousselhadji@gmail.com](mailto:oussousselhadji@gmail.com)>.

Unauthorized copying, distribution, resale, or reverse engineering is strictly prohibited. See [LICENSE](LICENSE) for full legal terms.
