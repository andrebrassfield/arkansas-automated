# AGENTS.md

## Purpose

Public site for Arkansas Automated. Static Astro build. Vercel deploys `main`.

## Commands

- Install: `npm ci`
- Test: `npm test` (`node --test tests/*.test.mjs`)
- Lint: absent
- Dev: `npm run dev` (`astro dev`, port 4321)
- Build: `npm run build`
- Preview: `npm run preview`

## File map

- `README.md`
- `RECEIPT.md`
- `package.json`
- `astro.config.mjs`
- `vercel.json`
- `src/`
- `tests/`
- `public/`
- `docs/`
- `.env.example`

## Guardrails

- `npm ci` is the install. Do not commit `.env`. This static site has no app secrets. See `README.md` and `.env.example`.
- No Node pin in the repo (`engines` and `.nvmrc` are absent).
- `vercel.json` disables deploy on `feat/**`. Do not turn that back on.
- Rendered pages must not contain em dashes or en dashes. SMS consent must not be pre-checked. See `tests/`.
- `src/lib/public-phone.test.mjs` sits outside `tests/` and `npm test` does not run it.
- Vercel remains the production deploy gate. This contract does not change that.
- README notes that older lint scripts are stale. Trust `package.json` for the test script.

## Role split

Scout reads. `agy` writes in `~/Code/_worktrees/arkansas-automated/<slug>` on `agent/agy/<slug>`. Hermes orchestrates. Dre merges. No DNS or production alias change without a named GO.

## Done gate

`npm run build && npm test` exits 0. The tests read `dist/`. A draft PR is not a merge.
