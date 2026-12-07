# Secret Garden

Secret Garden is a spell-first interactive experience. The opening screen asks for a spell; only after a valid spell does its independent Three.js scene unfold and reveal an animated ASCII garden.

![Moonflower desktop scene](./screenshots/moonflower-desktop.png)

## Features

- Original generative ASCII meadow with a bright moon, drifting clouds, stars, distant pines, layered daisies, swaying stems, grass, and fireflies.
- Six spell-linked, original animated ASCII compositions, revealed only after their Three.js experience and cinematic transition.
- A fullscreen garden canvas that adapts to viewport dimensions, with layered flowers, foliage, wildlife, and ambient details.
- A reusable catalog of flora, nature, and atmosphere decorations, with subtle independent motion.
- Create, edit, duplicate, delete, and locally save custom spells using curated compositions, palettes, decorations, transitions, and animation presets.
- The welcome screen accepts a spell command without listing available spells. Unknown commands are rejected; commands are case-insensitive.
- Procedural Three.js scenes and GSAP sequences load on demand. Escape returns to the welcome screen and clears the active experience.
- Click or tap the landscape to make a brief firefly ripple; pointer position gives the foreground a little breeze.
- Seven views of the same animated scene: Classic ASCII, Dense ASCII, Halftone dots, Binary, Blocks, Dither, and Monochrome.
- Three color palettes, adjustable character density, glow, grid dimensions, playback and speed controls, ambient effects, fullscreen, restart, and a new deterministic garden on demand.
- Export a garden as PNG or save and restore its settings on the current device.
- Responsive character-grid dimensions; rendering pauses off-screen or in a hidden tab and honours `prefers-reduced-motion`.
- No image filters, backend, accounts, or external runtime services.
- Secret experiences use Three.js and GSAP, load on demand, use a CSS fallback when WebGL is unavailable, and respect reduced-motion preferences.
- The "Prado" mode adds a fullscreen procedural WebGL meadow with a lunar sky, atmospheric clouds, an animated horizon, fireflies, adaptive resolution, ASCII filtering, and generated ambient audio.
- The "Espacio" mode adds a fullscreen Interstellar-inspired WebGL sequence with Gargantúa, Saturno, an interactive wormhole, Miller, and a tesseract scene; it includes scenario navigation, pointer parallax, adaptive quality, fullscreen, hidden-UI mode, and procedural ambience.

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
  art/moonflower.ts            Seeded moonlit garden and time-based ASCII frames
  art/forest.ts                Seeded forest, campfire, and character frames
  components/GardenCanvas.tsx  Canvas renderer and animation lifecycle
  features/ascii-garden/
    compositions/              Procedural spell gardens and reusable decoration overlays
    decorativeElements.ts      Typed flora, nature, and ambience catalog
  features/experience-orchestrator/
    state-machine/             Spell input, 3D, transition, reveal, return stages
    services/                  Spell-to-composition orchestration
    hooks/                     Timed animation and reveal transitions
  features/secret-experiences/
    engine/                    Shared Three.js and GSAP lifecycle managers
    services/                  Spell registry, detector, manager, storage, and typed events
    spells/                    Lazy-loaded built-in and preset-based custom experiences
    components/                Spell creator and personal grimoire
    types/                     Validated custom spell definitions
    effects/                   Particle and scene-resource utilities
    hooks/                     Reduced-motion-aware experience timing
  types/ascii-magic-art.d.ts   Narrow typings for the JavaScript library
  types/ascii.ts               Frame and palette types
  App.tsx                      Spell-first entry and post-reveal controls
  App.css                      Fullscreen garden, floating toolbar, and responsive controls
  index.css                    Global styles and reduced-motion affordances
tests/moonflower.test.ts       Determinism, spell gardens, dimensions, motion, and density
tests/secret-experiences.test.ts Command validation, state sequence, and lifecycle
```

The application starts in `SPELL_INPUT`; it does not mount or load the ASCII renderer at that point. After exact, case-insensitive validation, the orchestrator loads one spell scene, runs its animation, and transitions to `ASCII_REVEAL`. Only then is `GardenCanvas` dynamically imported and mounted. The animation controls are enabled after the first composition has formed. Escape or Return disposes the current experience and restores the spell-entry screen without changing the saved garden settings.

React owns small UI settings; a `ResizeObserver` selects a character-grid size from the viewport. The ASCII scene uses the library's `Grid` for its character and color planes, and returns frames in the same shape as its pieces (`text` plus a color-key layer). A seeded random generator makes each composition repeatable, while time-dependent lighting, breeze, blossoms, and particles animate independently. Garden settings can be exported as PNG or saved/restored locally.

Secret experiences run as a separate visual engine. The command detector and registry resolve exact, case-insensitive commands to dynamic imports; an `ExperienceManager` permits only one active experience. The readonly garden snapshot and lifecycle events cross a typed event bus, while the Three.js scenes cannot mutate garden controls. One renderer is reused across activations; each scene disposes its geometries and materials, GSAP timelines, listeners, resize observer, and animation frame on exit. Custom spells are validated data, never generated code; a bounded catalog of procedural experiences and visual presets is stored in local storage.

`requestAnimationFrame` draws at the scene's 24 fps target, scales elapsed time by the selected speed, clamps long frame gaps, and is cancelled on cleanup. Rendering pauses while the document is hidden or the canvas is not visible. The `prefers-reduced-motion` setting leaves a still scene while keeping style and palette interactions available. After a successful spell reveal, the floating toolbar opens garden settings, the spell workshop, save, export, and home actions without shrinking the fullscreen composition.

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
