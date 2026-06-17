# Space Invaders Web App

A simple, self-contained Space Invaders clone built with vanilla HTML, CSS, and
JavaScript — no frameworks, no build step, no external assets.

## Controls

- **&larr; / &rarr;** — move the ship
- **Space** — fire

Clear the alien grid to win. You have 3 lives; the game ends if an alien hits
you three times or the swarm reaches your ship.

## Run locally

It needs to be served over HTTP (not opened as a `file://` URL). Use any tiny
static server from the project root:

```sh
# Python 3 (no install needed on most systems)
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser.

Other equivalents if you prefer:

```sh
npx serve .            # Node
php -S localhost:8000  # PHP
```

## Files

- `index.html` — page markup and HUD
- `style.css` — retro neon styling
- `game.js` — game loop, input, movement, collisions, scoring
