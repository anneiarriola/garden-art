# Moonflower

An interactive, full-screen night garden composed of animated characters. Moonflower is a small digital world to wander through, not an ASCII editor: move the pointer to stir the flowers, tap the sky to scatter fireflies, and change the way the garden is drawn.

![Moonflower desktop scene](./screenshots/moonflower-desktop.png)

## Features

- Original generative ASCII meadow with a bright moon, drifting clouds, stars, distant pines, layered daisies, swaying stems, grass, and fireflies.
- Click or tap the landscape to make a brief firefly ripple; pointer position gives the foreground a little breeze.
- Seven views of the same animated scene: Classic ASCII, Dense ASCII, Halftone dots, Binary, Blocks, Dither, and Monochrome.
- Three color palettes, adjustable character density and glow, playback and speed controls, ambient effects, fullscreen, and a new deterministic garden on demand.
- Responsive character-grid dimensions; rendering pauses off-screen or in a hidden tab and honours `prefers-reduced-motion`.
- No image filters, backend, accounts, or external runtime services.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Production checks:

```sh
npm run lint
npm run test
npm run build
npm run preview
```

The scene tests use Node's built-in TypeScript type stripping (`node --experimental-strip-types`).

## Architecture

```text
src/
  art/moonflower.ts            Seeded scene layout and time-based ASCII frames
  components/GardenCanvas.tsx  Canvas renderer and animation lifecycle
  types/ascii-magic-art.d.ts   Narrow typings for the JavaScript library
  types/ascii.ts               Frame and palette types
  App.tsx                      Playback and interaction controls
  App.css                      Full-screen responsive control dock
  index.css                    Global styles and reduced-motion affordances
tests/moonflower.test.ts       Determinism, dimensions, motion, and density
```

React owns small UI settings; a `ResizeObserver` selects a character-grid size from the viewport. The scene uses the library's `Grid` for its character and color planes, and returns frames in the same shape as its pieces (`text` plus a color-key layer). A seeded random generator lays out pines, flowers, grass, clouds, and stars once for each scene size/seed. The frame function reuses those coordinates and only updates time-dependent lighting, breeze, clouds, twinkles, and particles.

`requestAnimationFrame` draws at the scene's 24 fps target, scales elapsed time by the selected speed, clamps long frame gaps, and is cancelled on cleanup. Rendering pauses while the document is hidden or the canvas is not visible. The `prefers-reduced-motion` setting leaves a still scene while keeping style and palette interactions available.

## ASCII Magic Art

Moonflower uses [`ascii-magic-art`](https://github.com/kailashsr38/ascii-magic-art) 1.1.0, an MIT-licensed toolkit. The scene imports `Grid` from `ascii-magic-art/lib/kit.js`; the renderer uses the package's `frameFor`, `paint`, `GlyphAtlas`, and visual looks in `ascii-magic-art/runtime`. The flowers and night landscape are original composition code, not bundled library pieces or image conversions.

The dependency's MIT notice is retained in [`NOTICE`](./NOTICE). Moonflower does not use the photo-derived `ocean-sunset` or `starry-ridge` pieces.

## Deploy to Vercel

The project is configured for Vite's static output (`npm run build`, `dist/`). To publish, authorize the Vercel CLI in your own terminal and link this folder to a Vercel project:

```sh
npm install --global vercel
vercel login
vercel
vercel --prod
```

For automatic deployments, import the authorized GitHub repository in Vercel and set the production branch to `main`. No public deployment URL is claimed until one is created and verified.

## GitHub

The intended repository is `anneiarriola/moonflower-ascii-garden`. At the time this project was prepared, GitHub's public repository search returned no matching repository; an existing private repository cannot be confirmed without account authorization. This local project is on `main` and has a local commit, but no remote repository was created and nothing was pushed. After confirming the name is still available, create an empty repository in your GitHub account, then run:

```sh
git remote add origin https://github.com/anneiarriola/moonflower-ascii-garden.git
git push -u origin main
```

Authenticate with Git Credential Manager or GitHub CLI in your own terminal; never put access tokens in the project.

## License

Moonflower source code is provided under the MIT License. See [`LICENSE`](./LICENSE) and the separate third-party notice in [`NOTICE`](./NOTICE).
