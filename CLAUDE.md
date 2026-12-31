# CLAUDE.md

Project guidance for Claude Code working in **Writopedia Landing (Crimson Edition)**.

## Project Overview

Full-service creative, branding, video, and AI solutions landing page.

- **Stack:** React 19, Vite 6, Three.js (`0.174` — GLTF, Draco, EXR environment lighting), GSAP (`ScrollTrigger`), Lenis smooth scrolling.
- **Entry & Data:** `index.html`, `src/main.jsx`, `src/App.jsx`, `src/data/writopedia.js`.
- **Styles:** `src/styles/main.css` (Crimson/garnet palette: `#E11D48`, `#BE123C`, `#881337`, `#4C0519`, `#1A040A`, cream `#F6F4EC`).
- **3D & Canvases:** `src/components/WebGLStage.jsx`, `HeadCanvas.jsx`, `PortraitCanvas.jsx`, `StyleSpecCanvas.jsx`, `TelemetryCanvas.jsx`, `TriangleCoverCanvas.jsx`, `src/webgl/shaders.js`.
- **Deployment:** Vercel (`vercel.json`, output dir `dist/`).

## Commands

```bash
npm install        # install dependencies
npm run dev        # local dev server (http://localhost:5176)
npm run build      # production build to dist/
npm run preview    # preview built dist/ bundle
```

## Working Rules

- Verify UI, layout, and build changes with `npm run build` before finishing.
- Do not modify or delete raw user media (`public/videos/Writopedia_Showreel_v12.mp4`, `public/logos/writopedia/new/`) unless explicitly asked.
- Keep brand copy in the DOM (not baked inside WebGL canvases) for SEO and accessibility.
- Respect `prefers-reduced-motion` and keep Core Web Vitals healthy (lock container dimensions, lazy-load heavy 3D assets, pause off-screen loops, dispose Three.js geometries/materials/textures on unmount).
- Keep Draco/glTF 3D assets lightweight and use `public/draco/` decoder files.

## Local Agent Skills

This repository uses **67 specialized agent skills** stored locally under `.agents/skills/<skill-name>/SKILL.md`.

> **Note:** `.agents/` is listed in `.gitignore`, so the raw skill folders are not committed to GitHub by default. See **[AGENT_SKILLS.md](./AGENT_SKILLS.md)** for the full catalog, trigger descriptions, and task-to-skill routing guide.

### Default Skills for Common Writopedia Tasks

| Task | Read First (`.agents/skills/<name>/SKILL.md`) |
| --- | --- |
| Three.js scene, camera, lighting, disposal | `threejs-webgl`, `threejs-animation`, `3d-web-experience` |
| GLSL shaders / WebGL background | `shader-glsl`, `webgl-expert`, `particle-system` |
| Combining Three.js + GSAP + Lenis | `web3d-integration-patterns`, `gsap-scrolltrigger` |
| Blender → glTF/GLB/Draco asset pipeline | `blender-web-pipeline`, `substance-3d-texturing` |
| Motion easing, choreography, performance | `animate`, `choreograph`, `animation-performance`, `fixing-motion-performance` |
| UI polish, spacing, mobile fixes, CLS | `baseline-ui`, `mobile-native`, `fix-layout-shift`, `ui-ux-pro-max` |
| Accessibility & SEO metadata / favicons | `fixing-accessibility`, `fixing-metadata` |
| React rendering & bundle optimization | `vercel-react-best-practices` |

Before starting any task covered by a skill above, read the corresponding `.agents/skills/<name>/SKILL.md` file when present locally.
