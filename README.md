# Utsav: Path of Light

A mobile-first 2D optical light-puzzle game celebrating **Diwali**, **Durga Puja**, and **Christmas**. Turn brass mirrors, steer arrow prisms, split rays, warp light through twin portals, time beams to the live dhak drumbeat, and blend coloured glass rays to illuminate every festive lamp, diya, and bauble.

## Pitch

**Utsav: Path of Light** blends tactile reflection puzzles with warm, living festival artistry. Across three atmospheric chapters—**Diwali** (guided by Meera), **Durga Puja** (guided by Arjun), and **Christmas** (guided by Clara)—each stage transforms a dark night scene into glowing celebration. Every solved beam path can be turned into a symmetric **Rangoli**, **Alpona**, or **Snowflake** art postcard and downloaded as a PNG.

## Features

- **3 Festival Worlds, 54 Stages (18 per world)**:
  - **Diwali** — Rooftop courtyards, clay diyas, and rising fireworks across 6×6 to 10×9 grids.
  - **Durga Puja** — Kolkata pandals, beat-timed **Dhak Beat Gates**, and the **Sandhi Puja** finale (`durga-puja-18`) lighting 108 earthen lamps.
  - **Christmas** — Snowy village scenes, **Stained Glass Ornaments** (red + green additive mixing into yellow), colour-matched baubles, and **The Village Tree** star finale (`christmas-18`).
- **Optical Equipment & Guide**:
  - **Brass Mirror** (Stage 1+), **Arrow Prism** (Stage 6+), **Crystal Splitter** (Stage 8+), **Twin Arch Portal** (Stage 11+), **Dhak Beat Gate** (Durga Puja 3+), and **Stained Glass Ornament** (Christmas 2+), all previewed in the in-game **Equipment Guide** modal.
- **Tutorials & Demos**:
  - Dedicated interactive 4-step **How to Play** tutorial (`rotate`, `light`, `undo`, `hint`) with animated hand guidance.
  - On-board **Demo Guide** for Stage 1 of each festival world (`diwali-1`, `durga-puja-1`, `christmas-1`) with Watch Demo and Skip controls.
- **Post-Level Navigation & Actions**:
  - After solving any stage, the completion dialog provides **Next Stage** (or **Choose World** / **Back to Lobby** on final and daily stages), **Beam Art Postcard**, **Replay**, and **Stages** (Back to stage select) so you can return cleanly after every level.
- **Date-Seeded Daily Puzzle & Streak Counter**:
  - Generates a deterministic, verified-solvable daily puzzle per UTC date (`YYYY-MM-DD`) rotating across all three worlds, with current and best daily streak tracking.
- **Beam-Art Postcards (PNG Export)**:
  - Converts your solved light path segments into 8-fold **Rangoli**, 8-fold **Alpona**, or 6-fold **Snowflake** symmetric art rendered to canvas and downloadable as a PNG. Saved postcards also appear in the Vault (up to 36 entries).
- **Star-Only Collectibles & Tools (No Real Money)**:
  - Unlock 4 lantern skins (**Classic Brass**, **Lotus Copper**, **Crimson Pandal**, **Frost Prism**) and craft 3 consumable tools (**Spark Hint**, **Time Freeze**, **Extra Undo**) using stars earned purely by playing.
- **Vault**:
  - 6-tab Vault modal displaying **Guides** (3 characters with mood dialogue), **Lanterns** (4 skins), **Postcards**, **Badges** (6 achievement badges), **Facts** (9 unlockable cultural festival fact cards), and **Tools**.
- **Stats Screen with Animated Charts**:
  - Displays real saved player data across summary KPIs and 3 animated SVG charts: **Stars per World**, **Solve Times**, and **Moves vs. Par** with world filter tabs.
- **Festival Music & Sound Effects**:
  - Distinct world soundtracks synthesized via Web Audio (**Sitar & Tabla** for Diwali, **Dhak, Kansi & Agamani Shehnai** for Durga Puja, **Celesta & Sleigh Bells** for Christmas) plus optional MP3 override support in `public/audio/`.
- **Visual Polish, Accessibility & Settings**:
  - Full-screen animated night sky landing page with optional opening intro, parallax festival backdrops, diya sparks, fireworks, snow, floating lanterns, and smooth screen transitions.
  - Dedicated **Settings** screen with **Master Audio**, independent **Music** and **Effects** toggles + volume sliders, **Test chime** button, **Vibration** (haptics) toggle, **Colour-blind symbols** toggle (high-contrast diamond, triangle, and star markers stamped onto coloured beams, ornaments, and baubles), **Reduced Motion** toggle (also honors OS `prefers-reduced-motion`), **Replay** tutorial button, and **Reset** saved progress with an accessible confirmation dialog. Audio and accessibility settings stay intact when progress is reset.
- **Local Persistence**:
  - Progress, best stars/moves/times, daily streaks, unlocked skins, tools, postcards, and preferences save automatically to `localStorage`.

## Controls

### Touch / Mouse
- **Tap / Click a Mirror or Splitter**: Toggle orientation between `/` and `\`.
- **Tap / Click an Arrow Prism**: Rotate clockwise (`↑` → `→` → `↓` → `←`).
- **Bottom Action Dock**: **Undo** (1 free per stage, then uses Extra Undo charges), **Hint** (highlights an unaligned tile), **Reset** (restart current stage), plus **Spark Hint**, **Freeze**, and **Extra Undo** power-tool buttons.
- **Top Bar**: **Back**, **Pause** (in play), and **Mute / Unmute**.
- **Level Complete Dialog**: **Next Stage**, **Beam Art Postcard**, **Replay**, and **Stages** (Back).

### Keyboard Shortcuts
| Key | Action |
| --- | --- |
| `Enter` / `Space` | Start from the Lobby (`title`) screen |
| `M` | Toggle Master Audio mute |
| `Esc` / `P` | Pause / resume during gameplay (while unsolved) |
| `Esc` | Go back on sub-screens; dismiss Reset confirmation dialog in Settings |
| `R` | Restart the current stage |
| `Z` | Undo the last move |
| `H` | Toggle Hint highlight |

### URL Query Parameters
- `?autostart=1` — Jump straight into the active starting level.
- `?level=<id>` — Open a specific stage (e.g. `?level=christmas-5`, `?level=durga-puja-18`).
- `?daily=1` — Launch today's date-seeded daily puzzle.
- `?tutorial=1` — Launch the interactive 4-step tutorial.
- `?screen=lobby` or `?screen=stats` — Open directly to the Lobby or Stats screen.

## Folder Structure

```text
.
├── index.html                  # HTML entry point & Google Fonts links
├── metadata.json               # App name & description metadata
├── package.json                # Scripts & dependencies
├── public/
│   └── audio/
│       └── README.md           # Optional MP3 override filenames for music & SFX
├── src/
│   ├── main.tsx                # React root mount
│   ├── App.tsx                 # Top-level screen router, audio/haptics/state wiring
│   ├── index.css               # Tailwind v4 import & keyframe animations
│   ├── assets/
│   │   └── images/             # Character portrait artwork (Meera, Arjun, Clara)
│   ├── audio/
│   │   ├── audioConfig.ts      # Volume math, file paths & festival music arrangements
│   │   ├── audioConfig.test.ts # Unit tests for audio math & scales
│   │   └── audioManager.ts     # Web Audio bus router, MP3 loader & synth fallback
│   ├── components/
│   │   ├── EquipmentGuideModal.tsx  # Equipment reference modal
│   │   ├── FestivalCharacters.tsx   # Portrait & avatar renderer for guides
│   │   ├── GameCanvas.tsx           # Persistent 60fps HTML5 2D game canvas host
│   │   ├── LandingIntroCanvas.tsx   # Opening night-sky intro animation
│   │   ├── LandingNightCanvas.tsx   # Living night sky, lanterns & fireworks backdrop
│   │   ├── LobbyModals.tsx          # 6-tab Star Vault modal
│   │   ├── PostcardModal.tsx        # Beam-art postcard preview & PNG download modal
│   │   ├── StarRatingRow.tsx        # 1–3 star indicator row
│   │   ├── StatsCharts.tsx          # Animated SVG charts for Stats screen
│   │   ├── TopBar.tsx               # Shared navigation, pause & mute header
│   │   ├── TutorialHand.tsx         # Pointing hand overlay for tutorials
│   │   └── WorldGlyph.tsx           # Minimal festival emblem SVGs
│   ├── engine/
│   │   ├── canvasRenderer.ts   # Board, beams, tiles, colour-blind glyphs & particles
│   │   ├── characters.ts       # Guide profiles, moods & dialogue lines
│   │   ├── collectibles.ts     # Star-only lantern skins & tool crafting/consumption
│   │   ├── dailyPuzzle.ts      # Deterministic UTC daily puzzle generator & streaks
│   │   ├── dhakBeat.ts         # Beat cycle clock for Durga Puja pandal gates
│   │   ├── equipment.ts        # Optical equipment metadata
│   │   ├── haptics.ts          # Safe navigator.vibrate cue helper
│   │   ├── lightPath.ts        # BFS optical ray tracer & additive colour mixing
│   │   ├── lobby.ts            # Summary player stats & Vault badge evaluator
│   │   ├── navigation.ts       # Back-screen routing, body state & unlock helpers
│   │   ├── parallax.ts         # Normalized parallax & ambient drift math
│   │   ├── parallaxScenes.ts   # Diwali, Durga Puja & Christmas canvas backdrops
│   │   ├── postcardArt.ts      # Rangoli, Alpona & Snowflake symmetry generator
│   │   ├── postcardRenderer.ts # Offscreen postcard canvas renderer & PNG exporter
│   │   ├── scoring.ts          # Par-move star rating, timer formatting & hint finder
│   │   ├── stageTutorial.ts    # Stage 1 demo guide configs for all 3 worlds
│   │   ├── stats.ts            # Detailed per-world & per-stage stats aggregation
│   │   ├── storage.ts          # localStorage load/save/clear with sanitization
│   │   ├── tutorial.ts         # Interactive 4-step tutorial state machine
│   │   ├── types.ts            # Shared TypeScript interfaces & types
│   │   ├── vault.ts            # Character unlocks, 9 fact cards & saved postcards
│   │   ├── visualEffects.ts    # Particle burst physics & 3D card tilt helpers
│   │   └── *.test.ts           # Node built-in unit tests for pure engine logic
│   ├── levels/
│   │   ├── data/
│   │   │   ├── diwali.json     # 18 Diwali stages
│   │   │   ├── durga-puja.json # 18 Durga Puja stages
│   │   │   └── christmas.json  # 18 Christmas stages
│   │   ├── levels.ts           # Level loader & lookup helpers
│   │   └── worlds.ts           # World metadata (names, taglines, counts)
│   ├── screens/
│   │   ├── LandingScreen.tsx   # Showcase landing page with 3D-tilting world cards
│   │   ├── LevelSelectScreen.tsx # Stage grid for the chosen world
│   │   ├── PlayScreen.tsx      # HUD, power tools, pause, tutorial & win dialogs
│   │   ├── SettingsScreen.tsx  # Audio, haptics, colour-blind, motion & reset UI
│   │   ├── StatsScreen.tsx     # KPI cards, world filters & animated charts
│   │   ├── TitleScreen.tsx     # Main festival lobby, daily puzzle & Vault entry
│   │   └── WorldSelectScreen.tsx # Festival chapter chooser
│   └── styles/
│       └── theme.ts            # Per-world colour palettes & CSS variable generator
├── tsconfig.json
└── vite.config.ts
```

## Setup

### Prerequisites
- Node.js 20+ (with `npm`)

### Local Development
```bash
npm install
npm run dev
```
The app runs at `http://localhost:3000`.

### Build, Type-Check & Tests
```bash
npm run build
npm run preview
npm run lint
npx --yes tsx --test src/engine/*.test.ts src/audio/*.test.ts
```

### Environment Variables
No environment variables are required to play or build **Utsav: Path of Light**—it runs entirely in the browser with `localStorage`. The template `.env.example` lists `GEMINI_API_KEY` and `APP_URL` for hosting environments, but the game does not call any external APIs at runtime.

### Optional Custom Audio
Drop MP3 files into `public/audio/` using the filenames documented in `public/audio/README.md` (`music-diwali.mp3`, `music-durga-puja.mp3`, `music-christmas.mp3`, and `sfx-*.mp3`). When omitted, the game automatically uses its built-in Web Audio synthesizer.

## AI Use

- **Development & Design**: Built with AI-assisted coding, puzzle verification, refactoring, and documentation tooling.
- **Character Portraits**: The three guide portraits stored in `src/assets/images/` (Meera, Arjun, and Clara) were generated with AI image generation.
- **Runtime Behavior**: The shipped game makes **no** AI, LLM, or external API calls during play. All ray tracing, daily puzzle generation, audio synthesis, postcard rendering, and stats run deterministically on the client.

## Asset Credits

- **Character Portraits** (`src/assets/images/`): AI-generated original artwork for Meera (`meera_lamp_keeper_*.jpg`), Arjun (`arjun_dhaki_drummer_*.jpg`), and Clara (`clara_glass_artisan_*.jpg`).
- **Graphics & Postcards**: 100% procedural HTML5 Canvas and inline SVG rendering created for this project (no external stock sprites or textures).
- **Audio**: Procedural Web Audio API synthesis built into `src/audio/audioManager.ts`. Optional custom MP3 files can be placed in `public/audio/` by the player or developer.
- **Typography**: `Cinzel` and `Plus Jakarta Sans` loaded from Google Fonts via `index.html`.
- **Icons**: [`lucide-react`](https://lucide.dev/).
