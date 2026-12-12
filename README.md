# Writopedia Landing (Crimson Edition)

Full-service creative, branding, video, and AI solutions landing page built with React 19, Vite 6, Three.js, GSAP, and Lenis.

## Tech Stack

- **Framework:** React 19 + Vite 6
- **3D / Shaders:** Three.js (GLTF + Draco + EXR environment lighting)
- **Motion & Scroll:** GSAP (`ScrollTrigger`) + Lenis

## Local Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:5176`.

## Build & Preview

```bash
npm run build
npm run preview
```

Production assets are emitted to `dist/`.

## Deploying to Vercel

This repository is pre-configured for Vercel via `vercel.json`:

- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- SPA rewrite fallback to `/index.html` and cache/security headers are configured automatically.

Import the GitHub repository in Vercel and deploy with default settings (no environment variables required).
