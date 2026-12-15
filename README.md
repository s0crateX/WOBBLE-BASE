<div align="center">
  <img src="public/share-dna.png" alt="WOBBLE BASE — DNA, genes and mutations" width="100%" />

  <br /><br />

  <h1>WOBBLE BASE</h1>
  <p>
    <strong>Mobile-first, offline-capable Grade 9 interactive DNA structure, replication, and mutation lab.</strong>
  </p>

  <p>
    <a href="https://wobble-base.pages.dev">Live App</a>
    &nbsp;&middot;&nbsp;
    <a href="https://wobble-base.pages.dev/teacher">Teacher Mode</a>
    &nbsp;&middot;&nbsp;
    <a href="output/pdf/Wobble-Base-Complete-Guide.pdf">Complete Guide (PDF)</a>
    &nbsp;&middot;&nbsp;
    <a href="output/pdf/Wobble-Base-Student-Guide.pdf">Student Guide (PDF)</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Three.js-WebGL-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/PWA-Offline--First-5a0fc8?style=flat-square&logo=pwa&logoColor=white" alt="PWA Offline-First" />
    <img src="https://img.shields.io/badge/Deployed-Cloudflare%20Pages-f38020?style=flat-square&logo=cloudflarepages&logoColor=white" alt="Cloudflare Pages" />
  </p>
</div>

---

## Overview

**WOBBLE BASE** is an eight-session, touch-first molecular genetics laboratory engineered for low-spec mobile devices and zero-connectivity classrooms. Learners build a double helix, model genetic hierarchy, transcribe and translate codons, simulate DNA replication, test point and chromosomal mutations, and evaluate real-world gene outcomes.

### Key Capabilities

| Pillar | Implementation |
| :--- | :--- |
| **Adaptive 3D / 2D Rendering** | Interactive WebGL double helix (`Three.js`) with automatic detection of low-spec devices and manual switching between `Auto`, `3D`, and lightweight `2D` SVG rendering. |
| **Offline-First PWA** | Full Workbox precaching (`vite-plugin-pwa`), build-time `offline-files.json` cache manifest verification, local Geist font bundling, and persistent `localStorage` learner profiles. |
| **Deterministic Genetics Engine** | Pure TypeScript biological models covering base pairing, hydrogen bonds, `DNA -> mRNA -> amino acid` translation, wobble degeneracy, frameshift detection, and chromosomal rearrangements. |
| **Classroom & Teacher Mode** | Isolated `/teacher` demo sandbox that preserves student progress, unlocks all 8 sessions for live demonstration, and includes a floating Codon Chart, Lab Log, SFX, and voice narration. |

---

## Mobile & Classroom Guides

Ready-to-distribute PDF guides generated from live mobile captures, including Android/iOS installation, offline readiness checks, session walkthroughs, and QR quick-launch codes:

| Edition | Pages | Audience | Contents |
| :--- | :---: | :--- | :--- |
| [**Complete Guide**](output/pdf/Wobble-Base-Complete-Guide.pdf) | 18 | Teachers & Facilitators | Mobile installation (Android & iOS), offline verification, 8-day lesson plan, Lab Log & Codon Chart workflows, and **Teacher Mode** (`/teacher`). |
| [**Student Guide**](output/pdf/Wobble-Base-Student-Guide.pdf) | 16 | Learners | Classroom-safe edition covering installation, offline setup, controls, and all 8 sessions with the teacher link excluded. |

---

## Curriculum Architecture

Each session follows a four-stage progression combining recall, interactive manipulation, lab modeling, and structured reflection:

| # | Session | Focus | 4-Step Flow |
| :-: | :--- | :--- | :--- |
| **1** | **Anatomy of DNA** | Double Helix Model | `Recall` &rarr; `Puzzle` &rarr; `Lab` &rarr; `Sketch` |
| **2** | **Levels of Genetic Organization** | Cell &rarr; Gene | `Review` &rarr; `Cards` &rarr; `Ladder` &rarr; `Reflect` |
| **3** | **From DNA to Protein** | Transcription & Codons | `Review` &rarr; `Predict` &rarr; `Lab` &rarr; `Model` |
| **4** | **DNA Replication Lab** | Unzip &middot; Build &middot; Seal | `Poll` &rarr; `Predict` &rarr; `Lab` &rarr; `Apply` |
| **5** | **Types of Point Mutations** | Point Mutations | `Review` &rarr; `Words` &rarr; `Lab` &rarr; `Apply` |
| **6** | **Chromosomal Mutations & Causes** | Card Sort & Mutagens | `Recall` &rarr; `Memory` &rarr; `Sort` &rarr; `Causes` |
| **7** | **Beneficial Effects of Mutations** | Adaptation & Wobble | `Recall` &rarr; `Claim` &rarr; `Lab` &rarr; `Cases` |
| **8** | **Harmful & Neutral Effects** | DNA &rarr; Organism Lab (`HBB`, `CFTR`, `TP53`, `MC1R`) | `Recall` &rarr; `Mystery` &rarr; `Lab` &rarr; `Classify` |

---

## Project Structure

```text
WOBBLE-BASE/
├── output/pdf/                 # Printable mobile & teacher PDF guides
├── public/                     # PWA icons, OG share card, self-hosted Geist font
├── src/
│   ├── App.tsx                 # Route shell (/ & /teacher), lazy session loader, global sheets
│   ├── components/             # 3D/2D helix views, Codon Chart, Lab Log, GuidedCheck, UI primitives
│   ├── hooks/                  # PWA install/offline readiness, device profiling, voice & quiz hooks
│   ├── lib/                    # Curriculum data, genetics engine, wobble/outcomes logic, storage, tests
│   └── sessions/               # Lazy-loaded interactive Modules 1–8 + shared GeneLab
├── index.html                  # Mobile viewport, PWA meta tags, Open Graph metadata
├── package.json                # Scripts & dependencies
└── vite.config.ts              # Vite + Tailwind CSS v4 + Workbox PWA manifest configuration
```

---

## Local Development

### Prerequisites

- **Node.js** 20+ (or **Bun**)

### Setup & Scripts

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Run the unit test suite (30 tests across genetics, curriculum, storage, and voice)
npx tsx --test src/**/*.test.ts

# Build production bundle & generate service worker / offline manifest
npm run build

# Preview production build locally
npm run preview
```

---

## Routes & Classroom Controls

- **Student App:** `/` — Persists learner profile, session checkpoints, badges, and Lab Log notes locally per device. Append `?autostart=1` to bypass onboarding with a default `Explorer` profile.
- **Teacher Mode:** `/teacher` — Launches an isolated demo state with separate storage and a toggle in **Device Settings** to unlock all 8 sessions for projector or screen-share walkthroughs.
- **Offline Verification:** Built bundles emit `dist/offline-files.json` from Workbox's precache entries so devices can confirm every lesson chunk, stylesheet, icon, and font is cached before disconnecting.
