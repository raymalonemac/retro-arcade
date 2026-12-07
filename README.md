# RETRO//ARCADE

Original retro arcade games that run in the browser. Each game is a single HTML file, with no build step and no dependencies.

**Play:** https://raymalonemac.github.io/retro-arcade/

## Games

| Game | Style | Controls |
|------|-------|----------|
| [Tether](games/tether/) | Rope-cutting physics puzzle: feed the energy orb to BOLT the robot | Drag to cut (mouse or touch), tap to pop bubbles, R restart |
| [Hivestorm](games/hivestorm/) | Formation shooter: diving bugs, tractor-beam queens, double fighter, bonus flights | ← → move, Space fire, M music |
| [Steel Horizon](games/steelhorizon/) | First-person vector tank battle with radar, missiles and saucers | ← → turn, ↑ ↓ forward / reverse, Space fire, M music |
| [Starhold](games/starhold/) | Planet defence scroller: save colonists from snatchers on a wrapping world, with a scanner | ← → fly / turn, ↑ ↓ climb / dive, Space fire, X smart bomb, M music |
| [Volt Rider](games/voltrider/) | Neon motorcycle racer: rival bikers fire back, checkpoints extend the clock | ← → steer, ↑ throttle, ↓ brake, Space fire, X boost |
| [Deepline](games/deepline/) | Side-scrolling cave shooter with an acid techno soundtrack at 130 BPM | Arrows move, Space fire, X bomb, M music |
| [Shardfield](games/shardfield/) | Vector rock shooter with a shield that drains | ← → rotate, ↑ thrust, Space fire, ↓ shield |

All games use the same arcade keys:

- `5`: insert a coin (also switches to full screen)
- `1`: start
- `Esc`: leave full screen

### With a game controller

Connect a controller over Bluetooth (or USB) and press any button. Controllers with the standard layout work right away:

| Controller | Arcade action |
|------------|---------------|
| D-pad or left stick | Arrows |
| A / Cross, X / Square | Fire (`Space`) |
| B / Circle, Y / Triangle, RB / R1 | Bomb, smart bomb or boost (`X`) |
| Start / Options | Coin + start (`5` then `1`) |
| Select / Share | Coin (`5`) |
| LB / L1 | Music (`M`) |

Any other controller: open [controller.html](controller.html), check that the browser sees it, and plug cables from its buttons (left) to the arcade actions (right), or tap an action and press the button. Controllers that act as a keyboard can be set up there too. The setup is saved in that browser and used by every game. All of this lives in `shared/gamepad.js`, which turns controller presses into the arcade keys above, so the games themselves don't change.

On iPhone and iPad, every browser (Safari, Chrome…) only sees controllers Apple supports: Xbox, PlayStation, Switch Pro and MFi. Cheap controllers that move a pointer on the screen in their iOS mode can't be used. Safari on iPad stops reading controller buttons in true full screen ([WebKit bug 311151](https://bugs.webkit.org/show_bug.cgi?id=311151)), so while a controller is in use the games fill the browser window instead.

### On a phone or tablet

Tap the game to play (it goes full screen). Then:

- **One finger** anywhere on the screen moves: drag it.
- **A second finger** fires: tap it, or hold it down to keep firing.
- Extra actions (Bomb, Smart bomb, Shield, Boost, music) are small buttons at the bottom of the screen.

| Game | Moving finger |
|------|---------------|
| Hivestorm | Your fighter follows your finger's left/right motion. Plays upright too |
| Steel Horizon | A stick: push up to drive, pull down to reverse, left/right to turn |
| Starhold | A stick: left/right flies and turns you around, up/down climbs and dives |
| Volt Rider | Finger down = throttle, drag left/right to steer, pull down to brake |
| Deepline | The ship follows your finger's motion, so your finger never covers it |
| Shardfield | Drag toward where you want to point; a long drag also thrusts |

Landscape works best (Hivestorm also plays upright).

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

## High scores and stats

Every game (except Tether, a puzzle) keeps a classic 3-letter TOP 5 with each player's country flag,
shown on the title screen. `stats.html` shows plays per game, countries, the last 30 days and the hall of fame.

- `shared/scores.js` is loaded by every game; `shared/config.js` holds the score server address.
- The score server is a free Cloudflare Worker with a D1 database: see `worker/README.md`.
- Until the server is connected, each device keeps its own TOP 5.
