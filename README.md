# MCWordle — Marvel Cinematic Characters Wordle

A daily Wordle-style guessing game for Marvel characters. One character is
picked for everyone each day; you get **5 guesses** to name them. Every guess
reveals attribute tiles — Phase/era, Studio, First Appeared In, Team, Species,
Gender, Role, and Power — colored green for an exact match, gold for a partial
match, and red for no match. Hints unlock as you guess, and a correct guess
reveals the character's portrait.

## What's in the game

- **263 characters** — the MCU from *Iron Man* (2008) through *Vision Quest*,
  plus Sony, Fox, Netflix, and Spider-Verse characters, variants, villains,
  and non-hero supporting characters.
- **Daily mode** — the same character for everyone each day. New players start
  with 5 days' worth of games (today is Daily #5).
- **Archive** — past days stay playable as practice; practice results never
  count toward the daily game.
- **Emoji mode** — guess the character from 6 emoji clues (2 more revealed per
  guess), with 4 guesses.

## Run it locally

It's a plain static site — no build step, no dependencies. The 263 character
portraits are base64 data URIs split across `img/img-*.js` chunk files that
`index.html` loads.

```bash
git clone <this repo>
cd mcwordle
python3 -m http.server 8000
# open http://localhost:8000
```

Serve the folder (above) rather than opening the file directly, so the
`img/` scripts load.

## Host it with GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repo, go to **Settings → Pages**.
3. Under "Build and deployment", choose **Deploy from a branch**, select
   `main` and `/ (root)`, then save.
4. Your game will be live at `https://<username>.github.io/<repo>/`.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The game — markup, styles, roster, and logic |
| `img/img-*.js` | Character portraits as base64 data URIs, split into chunks |
| `README.md` | This file |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as-is |

Portraits live in an `IMG_MAP` object built by the `img/img-*.js` chunks,
keyed by character slug — the character's name lowercased with punctuation
removed and spaces as hyphens — and `charImg()` looks each portrait up there.
