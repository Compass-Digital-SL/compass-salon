# HINDSIGHT: hair salon concept page

A Compass Digital portfolio concept for a fictional Colombo hair salon, told by the three-panel mirror the client sits in front of.

- Live: https://compass-salon.vercel.app/
- Static HTML, CSS and JS, no build step for hosting. The 3D scene lives in `src/scene.js` and is bundled with three.js into `assets/js/scene.js`:

```bash
npm install          # esbuild + three, only to rebuild the bundle
npm run bundle
npm test             # node --test
```

The page reads fully without JavaScript or WebGL, and under reduced motion it shows a still layout with CSS mirrors.
See DESIGN.md for the design system, PROJECT-HANDOVER.md for what to replace before a real launch, and CREDITS.md for photos and libraries.
