# Daydream Sim Lite

[Explore the apartment](https://wyu6609.github.io/simulation-lite/) · [Try Safe Mode](https://wyu6609.github.io/simulation-lite/?quality=ultra-low) · [Show frame timings](https://wyu6609.github.io/simulation-lite/?quality=auto&debug=performance)

A first-person Three.js apartment overlooking the Hudson. Start at the desk, stand up, carry a cat to the couch or watch the ferries from the bedroom. The desk monitor and phone open the same portfolio and keep your place as you move between them.

Lite is a standalone rebuild based on [Simulation at 720765e](https://github.com/wyu6609/simulation/tree/720765eb194605809f44f3c1219669bf33a3b0ba). It keeps the apartment floor plan, movement and interaction controls. The front door marks the end of the apartment. There is no garage, car model or second level.

## Controls

| Action | Phone | Keyboard and mouse |
| --- | --- | --- |
| Look around | Drag | Drag or use arrow keys |
| Walk | Use the joystick | WASD |
| Sit, stand or interact | Tap the object or nearby prompt | Click or press F |
| Return to the workstation | Desk View | G |
| Use the phone | Phone View | E |
| Enlarge the portfolio | Enlarge button | Z |
| Leave the display | Tap outside | Escape or click outside |
| Open settings | Tap the question mark | ? |

Try the sliding doors, refrigerator, laundry and shoe closets, lights, shower, medicine cabinet, adjustable bedroom desk and PC case. The four cats can move independently. Jersey City time, changing weather, the waterfront and the apartment sounds continue as you explore.

## Older phones

The browser needs WebGL 2 and hardware acceleration. Auto starts at the smallest tier when a touch device reports at most 4 GB of memory or four logical processors. It can reduce the drawing resolution further during sustained slow frames. Safe Mode forces the smallest tier. The browser draws buttons and text separately from the 3D scene.

| 3D quality | Maximum phone pixels | Maximum desktop pixels |
| --- | ---: | ---: |
| Ultra-low | 126,000 | 360,000 |
| Low | 188,000 | 650,000 |
| Medium | 300,000 | 1,100,000 |
| High | 520,000 | 1,800,000 |

The room uses vertex colors, merged geometry and flat contact shadows. Bathroom mirrors use static silver-gray surfaces without reflection render passes. The portrait monitor uses a baked wallpaper with a minute-updated clock, and outdoor cloud positions are fixed while weather and waterfront activity remain dynamic. The renderer skips rooms outside the camera view, pauses when the tab is hidden and suspends the covered 3D view while reading on a small screen.

## Measured workload

One matched run of both production builds used Chromium software WebGL, a 360 × 780 touch viewport at DPR 2, Ultra-low, reduced motion, fixed time, clear weather and a stub portfolio. Each build used its own resolution policy. Moving cats and camera timing can change these counts.

| Measurement | Simulation | Lite |
| --- | ---: | ---: |
| Unique local files requested, uncompressed | 2,184,176 B | 1,123,971 B |
| Estimated mesh and texture storage at the desk | 29.9 MiB | 6.6 MiB |
| Desk triangles | 15,780 | 10,480 |
| Lounge triangles | 6,934 | 5,274 |
| Kitchen island triangles | 27,130 | 8,120 |
| Desk / lounge / kitchen draw calls | 24 / 7 / 20 | 23 / 7 / 18 |

The storage estimate counts attached geometry buffers and textures. It excludes driver allocations, browser compositor memory and depth buffers. A physical LG K51 still needs a device test. To measure one, open the frame timings link, walk between the desk and kitchen, pan across the skyline, visit the bathroom, then rotate and resume from the background. Check frame times during movement because idle rendering slows intentionally.

## Development

Use Node.js 22 or 24 and npm.

```sh
npm ci
npm run dev
```

For production checks, run the following from the repository root.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run profile
```

The browser tests serve the built files from `dist`. To compare two builds, run `npm run profile -- ../simulation/dist dist`. Set `SIMULATION_URL` to run browser checks against a deployed copy. GitHub Actions tests changes to main and publishes the resulting static site to GitHub Pages.

The [asset notices](public/third-party-notices.txt) and [voice credits](public/audio/remarks/CREDITS.txt) accompany this repository.
