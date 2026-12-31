# Agent Skills Directory (Claude Code & Collaborators)

Complete catalog of the **67 specialized skills** configured in `.agents/skills/` for **Writopedia Landing (Crimson Edition)**.

> **Git note:** `.agents/` is excluded in `.gitignore`, so this file documents every skill's name, category, and purpose on GitHub while keeping the repository lightweight. Each local skill lives at:
> `.agents/skills/<skill-name>/SKILL.md`

---

## How to Use (Claude Code / Coding Agents)

1. Check the **Task Routing** table in [CLAUDE.md](./CLAUDE.md) or scan the categories below.
2. Read the smallest relevant set of `.agents/skills/<skill-name>/SKILL.md` files **before** editing code.
3. Combine meta-skills only when needed (e.g., `web3d-integration-patterns` + `gsap-scrolltrigger` + `threejs-animation`).
4. If `.agents/skills/` is not present in your clone, ask the repo owner for the local skills bundle or install only the skills your task requires.

---

## 1. 3D, WebGL, Shaders & Blender Pipeline (17)

| Skill | When to Use |
| --- | --- |
| `3d-web-experience` | Immersive 3D websites, product configurators, or scroll-driven 3D scenes (Three.js, R3F, Spline, WebGL). |
| `aframe-webxr` | Declarative HTML-first 3D, VR, AR, WebXR, or 360° media viewers built with A-Frame. |
| `babylonjs-engine` | Real-time 3D experiences, physics, PBR materials, or WebGL/WebGPU apps in Babylon.js. |
| `blender-web-pipeline` | Blender-to-glTF/GLB export, `bpy` automation, mesh optimization, compression, and texture baking for the web. |
| `lightweight-3d-effects` | Pseudo-3D illustrations, subtle depth, parallax card tilt, and lightweight hero visuals (Zdog, Vanta.js, Vanilla-Tilt.js). |
| `needle-engine` | Needle Engine web 3D projects on Three.js using `@needle-tools/engine` components and GLB scenes. |
| `particle-system` | Confetti, snow, smoke, sparks, constellation dot networks, flow-field/curl-noise effects, or GPU `THREE.Points`. |
| `playcanvas-engine` | Lightweight WebGL/WebGPU 3D applications and editor-first workflows using PlayCanvas. |
| `react-three-fiber` | Declarative React-based 3D scenes using React Three Fiber (R3F). |
| `shader-glsl` | Fragment shaders, noise/fbm gradients, SDFs, domain warping, transitions, distortion, and `ShaderMaterial` uniforms. |
| `spline-interactive` | No-code/visual 3D scenes, state-based interactions, and Spline-to-React/web exports. |
| `substance-3d-texturing` | Adobe Substance 3D Painter PBR material creation, texture baking, and web/glTF export workflows. |
| `threejs-animation` | Render loops, camera lerps, scroll-linked 3D, GLTF `AnimationMixer`, `InstancedMesh`, post-processing, and GPU disposal. |
| `threejs-webgl` | Core Three.js 3D scenes, cameras, meshes, materials, lighting, textures, and WebGL/WebGPU rendering. |
| `web3d-integration-patterns` | Meta-skill for integrating Three.js, GSAP ScrollTrigger, R3F, Motion, and React Spring together cleanly. |
| `webgl-expert` | Low-level WebGL API, GLSL shaders, buffers, rendering pipeline, and GPU performance optimization. |
| `webgpu-threejs-tsl` | WebGPU-enabled Three.js using TSL (Three.js Shading Language), node materials, compute shaders, and WGSL. |

---

## 2. Web Animation, Scroll & Motion Craft (18)

| Skill | When to Use |
| --- | --- |
| `animate` | Designing and implementing a new animation from scratch (purpose, tool, properties, easing, duration, interruption, exit). |
| `animated-component-libraries` | Selecting pre-built animated React components (Magic UI, React Bits) instead of hand-crafting animations. |
| `animation-performance` | Keeping animations within frame budget using composite-only properties, GPU layers, and main-thread optimization. |
| `animation-principles` | Tech-agnostic motion fundamentals: easing curves, overshoot/bounce, timing, stagger, and beat syncing. |
| `animejs` | Timeline choreography, stagger effects, and SVG morphing/path animations using Anime.js. |
| `barba-js` | SPA-like animated page transitions and routing views with Barba.js (pairs with GSAP ScrollTrigger). |
| `choreograph` | Coordinating multiple moving elements (hero entrances, staggered lists, view swaps, multi-step flows). |
| `fixing-motion-performance` | Auditing and fixing layout thrashing, scroll-linked jank, expensive blur effects, and compositor bottlenecks. |
| `gsap-scrolltrigger` | GSAP timelines, ScrollTrigger pinning, scrubbing, parallax, and scroll-driven DOM/SVG/Canvas/Three.js motion. |
| `locomotive-scroll` | Smooth scrolling, viewport detection, parallax, and horizontal scrolling with Locomotive Scroll. |
| `lottie-animations` | After Effects JSON/dotLottie vector animations and micro-interactions in web/React apps. |
| `motion-art-direction` | Senior creative direction for motion language, tone, energy, pacing, hierarchy, and restraint. |
| `motion-framer` | React motion components, variants, gestures, layout animations, `AnimatePresence`, and spring physics. |
| `react-spring-physics` | Physically driven spring dynamics, inertia scrolling, and gesture interactions via React Spring / Popmotion. |
| `review-animations` | Strict craft-bar review and critique of existing animation and motion code. |
| `rive-interactive` | State-machine vector animations with runtime input handling and data binding via Rive. |
| `scroll-reveal-libraries` | Lightweight fade/slide scroll reveals using AOS (Animate On Scroll) for simpler landing pages. |
| `web-animation-design` | Natural easing, springs, micro-interactions, modal/drawer transitions, and `prefers-reduced-motion` guidance. |

---

## 3. UI, Design Systems, Accessibility & React Performance (19)

| Skill | When to Use |
| --- | --- |
| `antigravity-design-expert` | Spatial, weightless, glassmorphism-based interactive web UIs with GSAP and 3D CSS. |
| `baseline-ui` | Fast cleanup/deslop pass for spacing, visual hierarchy, typography, and small layout defects. |
| `component-canvas` | Full-screen interactive pan/zoom canvas for exploring existing UI components and variants. |
| `create-canvas` | Freeform interactive canvas to compare and iterate on design concepts or outputs. |
| `create-design-md` | Documenting an existing product/site's visual system and design tokens into a persistent `DESIGN.md`. |
| `design-system` | Three-layer design token architecture (primitive → semantic → component), CSS variables, and component specs. |
| `extract-taste` | Capturing palette, typography, type scale, and signature visual moments from a reference site/image/video. |
| `fix-layout-shift` | Diagnosing and eliminating CLS / layout shift across slow loads, font swaps, images, and interactions. |
| `fixing-accessibility` | WCAG/HTML accessibility audits and fixes: ARIA labels, keyboard navigation, focus states, contrast, and form errors. |
| `fixing-metadata` | SEO metadata audits and fixes: titles, descriptions, canonical URLs, Open Graph, Twitter cards, favicons, JSON-LD. |
| `improve-ui` | Strictly read-only UI audit producing self-contained implementation plans against existing design evidence. |
| `mobile-native` | Native-feeling mobile web fixes: sticky hover, tap highlight, `100dvh`, input zoom, notches, overscroll, and touch UX. |
| `modern-web-design` | Modern web design patterns, scrollytelling, bold minimalism, cursor UX, glassmorphism, and accessibility. |
| `peachweb-design` | Peachweb 3D-product-builder marketing aesthetic (colors, typography, radii, spacing, component patterns). |
| `refine-taste` | Iteratively refining an extracted taste canvas closer to its source reference (`v2`, `v3`, ...). |
| `ui-skills-root` | Selecting the smallest useful UI Skills context via CLI before UI work. |
| `ui-styling` | Building accessible UIs with shadcn/ui (Radix + Tailwind), Tailwind utility styling, and canvas designs. |
| `ui-ux-pro-max` | Broad UI/UX design intelligence: styles, palettes, font pairings, UX guidelines, icons, charts, and stack patterns. |
| `vercel-react-best-practices` | React/Next.js performance guidelines: rendering patterns, bundle optimization, and data fetching. |

---

## 4. 2D Graphics, Video, Motion Graphics & Product Films (13)

| Skill | When to Use |
| --- | --- |
| `animated-infographic` | Sequenced infographic reveals, animated icons/pictograms, key-number counters, and flow connectors. |
| `chart-animation` | Data-driven animated charts, bar chart races, CSV-to-video statistics, and number counters/tickers. |
| `device-frames` | Placing screenshots, videos, or live UIs inside phone, tablet, laptop, monitor, or browser frames. |
| `explainer-video` | End-to-end 30–90s product/how-it-works explainer videos (script, storyboard, scene build, narration/captions). |
| `filming-software` | Camera-filmed software product videos with moving shots, rack focus, and hard cuts rendered to MP4. |
| `javascript-animation` | Zero-asset deterministic HTML5 Canvas animations rendered frame-by-frame to MP4. |
| `lower-thirds` | Broadcast overlays, name straps, corner bugs, and transparent WebM/ProRes 4444 graphics. |
| `photographing-software` | Photographic product shots of software on real-looking devices with depth of field and room lighting. |
| `pixijs-2d` | High-performance 2D WebGL/WebGPU graphics, sprite sheets, filters, and particle overlays using PixiJS. |
| `remotion-video` | Programmatic/data-driven React videos, showreels, and logo animations rendered to MP4/GIF with Remotion. |
| `repo-launch-video` | Short 15–30s launch/release videos and README GIFs built strictly from a repository's real code and facts. |
| `session-reels` | Turning past coding-agent sessions into swipeable short visual highlight reels with MP4 export. |
| `talking-head-b-roll` | Word-timed b-roll motion graphics overlaid onto talking-head recordings with alpha export. |

---

## Repository Status Notes

- **Total skills documented:** `67` (all verified to contain a `SKILL.md` file in `.agents/skills/`).
- **Tracking policy:** Keep `CLAUDE.md` and `AGENT_SKILLS.md` committed on GitHub so Claude Code and collaborators immediately understand available skills without committing large local `.agents/` folders.
- **Updating this file:** Whenever skills are added or removed in `.agents/skills/`, update the matching table row and counts above.
