# TOR Dice Roller

A small, dependency-free dice roller for **The One Ring** RPG, built as a static site for Cloudflare Pages.

> Unofficial fan-made tool. Not affiliated with Free League Publishing or Middle-earth Enterprises. The One Ring and its dice symbols are trademarks of their respective owners.

## Features

- Tap-to-select 1–2 Feat dice (d12) and 0–6 Success dice (d6)
- Favoured / ill-favoured Feat die handling when rolling two Feat dice
- Weary and Miserable conditions
- Total, automatic success (Gandalf rune) and automatic failure (Eye of Sauron while Miserable)
- Success-icon (6) count
- Roll history persisted in `localStorage`
- Mobile-first stacked layout with a full-screen history dialog on phones

## How a roll is resolved

1. Roll the selected Feat and Success dice.
2. With two Feat dice, keep the higher (Favoured) or lower (ill-favoured) result. The Eye counts as 0 and the Gandalf rune as 12 when comparing.
3. Weary: Success dice showing 1–3 count as 0.
4. The total is the kept Feat value plus the remaining Success dice.
5. A kept Gandalf rune is an automatic success. A kept Eye of Sauron is an automatic failure only while Miserable.
6. The app shows the total; compare it to your Target Number. Success icons are the number of Success dice showing 6.

## Local development

No build step, framework, or npm dependencies.

```bash
wrangler pages dev public
# or
python3 -m http.server 8000 --directory public
```

Then open the printed local URL.

## Project structure

```
public/
  index.html   Markup and dice controls
  styles.css   Ivory-and-red dice theme, layout, history dialog
  app.js       Roll engine, rendering, localStorage history
  _headers     Cloudflare Pages security headers
  robots.txt   Crawler policy
  sitemap.xml  Sitemap
.github/
  dependabot.yml
  workflows/ci.yml
```

## Deployment

Cloudflare Pages with Git integration:

- Production branch: `main`
- Build command: none
- Build output directory: `public`

## License

MIT © 2026 Alvaro Cavalcanti. See [LICENSE](LICENSE).
