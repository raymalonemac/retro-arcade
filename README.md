# RETRO//ARCADE

Original retro arcade games that run in the browser. Each game is a single HTML file, with no build step and no dependencies.

**Play:** https://raymalonemac.github.io/retro-arcade/

## Games

| Game | Style | Controls |
|------|-------|----------|
| [Volt Rider](games/voltrider/) | Neon motorcycle racer: rival bikers fire back, checkpoints extend the clock | ← → steer, ↑ throttle, ↓ brake, Space fire, X boost |
| [Deepline](games/deepline/) | Side-scrolling cave shooter with an acid techno soundtrack at 130 BPM | Arrows move, Space fire, X bomb, M music |
| [Shardfield](games/shardfield/) | Vector rock shooter with a shield that drains | ← → rotate, ↑ thrust, Space fire, ↓ shield |

All games use the same arcade keys:

- `5`: insert a coin (also switches to full screen)
- `1`: start
- `Esc`: leave full screen

### On a phone or tablet

Tap the game to play (it goes full screen). Then:

- **One finger** anywhere on the screen moves: drag it.
- **A second finger** fires: tap it, or hold it down to keep firing.
- Extra actions (Bomb, Shield, Boost, music) are small buttons at the bottom of the screen.

| Game | Moving finger |
|------|---------------|
| Volt Rider | Finger down = throttle, drag left/right to steer, pull down to brake |
| Deepline | The ship follows your finger's motion, so your finger never covers it |
| Shardfield | Drag toward where you want to point; a long drag also thrusts |

Landscape works best.

Keys are read by their position on the keyboard, so they work on any layout (US, French, Canadian French…). On an iPad with a keyboard attached, tap the screen once if the keys don't respond.

## Adding a game

1. Put it in `games/<name>/index.html`.
2. Add an entry to the `GAMES` list in `index.html`, along with a small preview function in `PREVIEWS`.

## Run locally

Any static file server works:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

---

Designed by Ray Malone
