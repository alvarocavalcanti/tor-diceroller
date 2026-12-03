# AGENTS.md

Project instructions for `tor-diceroller`.

## Overview

Static, dependency-free dice roller for The One Ring RPG. Vanilla HTML, CSS, and JavaScript with no build step and no runtime packages.

## Layout

- `public/` — the deployed site: `index.html`, `styles.css`, `app.js`, `_headers`, `robots.txt`, `sitemap.xml`
- `REQUIREMENTS.md` — product specification
- `dice set.jpg` — local visual reference, intentionally gitignored
- `.github/` — Dependabot configuration and CI

## Commands

- Local preview: `wrangler pages dev public` or `python3 -m http.server 8000 --directory public`
- Syntax check: `node --check public/app.js`
- Deploy: Cloudflare Pages Git integration (production branch `main`, output directory `public`, no build command)

## Conventions

- Keep `app.js` a classic script (no ES modules) so the site also works when opened directly.
- No frameworks, bundlers, or runtime dependencies.
- History key: `tor-roller.history.v1`; cap at 100 entries.
- Dice rules: Eye of Sauron = 0; Gandalf rune = automatic success and 12 for comparison; Weary zeroes Success dice showing 1–3; Miserable plus a kept Eye is an automatic failure.
- Do not commit `dice set.jpg` or other third-party imagery.
