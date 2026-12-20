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

## Classroom use

WOBBLE BASE is a Grade 9 science lab for individual learners or pairs sharing a device. Open the [student app](https://wobble-base.pages.dev/), enter a nickname or use **Suggest name**, then choose **Open sessions**. The hub shows progress and offers **How to play**.

- [Student guide · 16 pages](output/pdf/Wobble-Base-Student-Guide.pdf) covers setup, all eight labs, the mRNA chart, notes and troubleshooting. Share this edition with learners.
- [Complete guide · 18 pages](output/pdf/Wobble-Base-Complete-Guide.pdf) adds a demonstration QR code and a classroom plan.
- [Teacher demo](https://wobble-base.pages.dev/teacher) opens all eight sessions with separate local progress. This is a public demonstration route. It does not manage student accounts or collect grades.

### The lesson sequence

Every session follows **Explore → Activity → Check**. Work through the model, apply the idea, then answer the A–D questions. A missed answer gives a hint and another try. Completing the Check unlocks the next lesson in student mode.

| Session | Explore | Activity |
| --- | --- | --- |
| 1 · Anatomy of DNA | Inspect five features of the double helix. | Label the DNA ladder. |
| 2 · Genetic organization | Visit cell, nucleus, chromosome, DNA and gene in order. | Arrange and label all five levels. |
| 3 · DNA to protein | Transcribe, translate, edit one base and save both runs. | Trace the pathway from a gene to a trait. |
| 4 · Replication | Tap an enzyme or its gold target. Pair the bases and seal the strands. | Explain why the copies match and what each inherits. |
| 5 · Point mutations | Build ATCGGA and compare substitution, insertion and deletion. | Identify the edit in each sequence pair. |
| 6 · Chromosomal mutations | Sort chromosome pairs or use four picture clues. | Identify the cause shown in each scene. |
| 7 · Beneficial effects | Compare codons and growth under two food conditions. Explore four real cases. | Use the comparison chart to defend a claim with a partner. |
| 8 · Harmful and neutral effects | Test HBB, CFTR, TP53 and MC1R. In 3D, switch between the protein and its effect. | Compare the examples and classify five cases with evidence. |

The short sequences teach translation. Session 7’s sugar example uses hypothetical enzyme behavior. Session 8’s protein models illustrate functions and possible effects. These examples cannot predict folding or health outcomes for a real variant.

### Device setup and data

- Stay online until **Ready offline · All 8 sessions** appears. Test a lesson offline before class. Adding a Home Screen icon alone does not confirm a complete download. External references still require internet access.
- In **Settings**, choose Auto, 3D or 2D. WebGL availability affects 3D support. Narration depends on the voices available on the device.
- Progress, badges and Lab Log entries stay in this browser on this device. Use **Switch learner** for a shared device and a distinct nickname for each group. Download a report or use **Print / PDF** before clearing site data. Reports are for reading and cannot restore progress.

## Development

Use Node.js 22.12+ or 24. The repository includes a Bun lockfile. With Bun installed, use `bun install --frozen-lockfile`. For an npm setup, run `npm install --no-package-lock`.

```sh
npm run dev
npm run lint
npx tsx --test src/**/*.test.ts
npm run build
npm run preview
```

Development defaults to port 3000. Use the preview URL printed by Vite to test the production service worker on localhost. The root route opens the learner app. The /teacher route opens demo mode.

- **src/sessions** contains the eight lessons and Gene Lab.
- **src/components** contains 3D and 2D models, shared controls, the codon chart, Lab Log and Guided Check.
- **src/lib** contains curriculum content, genetics calculations, learner storage and tests.
- **src/hooks** manages lesson state, audio, device capabilities and offline readiness.

## Production

Cloudflare Pages project **wobble-base** uses Direct Upload with **main** as its production branch. A GitHub push alone does not update the site.

Build from the release commit. Verify the student and teacher routes, offline reload and both graphics modes. Publish the contents of **dist** at the site root, excluding legacy reference material under **assets/aistudio**. Keep the generated service worker, web manifest, offline-files.json and all versioned lesson assets together. After deployment, verify both routes against the new asset filenames in a clean browser.
