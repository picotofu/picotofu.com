# ASCII Animation Wallpaper

Zero-dependency HTML5 `<canvas>` ambient wallpaper collection with 10 randomized, infinite ASCII scenes. Built with plain ES modules (no build step) so it can be deployed directly to GitHub Pages or imported selectively into any web app.

## Scenes

| Scene | Module | Trigger Action | Description |
| --- | --- | --- | --- |
| Fireplace | `scenes/fireplace.js` | Stoke | Frameless cellular-automata fire & sparks |
| Snow | `scenes/snow.js` | Gust | Falling flakes, drifting 1/5–1/3 ground accumulation, wind erosion & calm↔squall cycle |
| Rain | `scenes/rain.js` | Thunder | Wind-angled rain streaks (no water buildup) & subtle ambient lightning |
| Aurora | `scenes/aurora.js` | Flare | Rippling emerald/cyan/violet curtains over twinkling stars & mountain ridge |
| Fireflies | `scenes/fireflies.js` | Pulse | Warm pulsing lights drifting over swaying dark meadow grass |
| Ocean | `scenes/ocean.js` | Wave | Moonlit perspective swells & shore foam *(wave motion still WIP)* |
| Sakura | `scenes/sakura.js` | Swirl | Tumbling petals with a light gust-swept bottom bed |
| Meteor | `scenes/meteor.js` | Shower | Twinkling starfield with diagonal streaking meteors |
| Koi Pond | `scenes/koi.js` | Pebble | Top-down jade pond with koi gliding under notched waterlilies & ripples |
| Fireworks | `scenes/fireworks.js` | Launch | Random-color shells with 13 burst types (`peony`, `chrysanthemum`, `pistil`, `willow`, `palm`, `waterfall`, `brocade`, `ring`, `comet`, `crossette`, `multibreak`, `fish`, `dragonegg`), subtle sky glow, and sparse drifting stars |

## Usage

### Full Collection

```js
import { createAsciiWallpaper } from './engine.js';
import { SCENES } from './scenes/index.js';

const wallpaper = createAsciiWallpaper('#wallpaper-bg', {
  mode: 'fireflies',
  scenes: SCENES,
  fps: 20,
  intensity: 1.0, // 0.3–2.6
  color: true,
  respectReducedMotion: true,
});
```

### Selective Import (Tree-shakeable)

```js
import { createAsciiWallpaper } from './engine.js';
import { createFirefliesScene } from './scenes/fireflies.js';
import { createKoiScene } from './scenes/koi.js';

const wallpaper = createAsciiWallpaper('#wallpaper-bg', {
  mode: 'koi',
  scenes: {
    fireflies: createFirefliesScene,
    koi: createKoiScene,
  },
});

wallpaper.setMode('fireflies');
wallpaper.trigger();
wallpaper.destroy();
```

Include the `body[data-wallpaper-mode="..."]` rules from `styles.css` for the matching static ambient background gradients.

## GitHub Pages

Copy this directory into a repository root (or `docs/`), enable GitHub Pages, and serve `index.html`. Direct scene links work via `?mode=<id>` (e.g. `?mode=koi`, `?mode=fireflies`).

## Notes for Mobile

Keep animated wallpaper opt-in (default off) on mobile, and avoid `backdrop-filter: blur(...)` on panels layered over the canvas — use translucent opacity/alpha instead to save battery.
