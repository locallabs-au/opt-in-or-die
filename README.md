# OPT IN OR DIE

A single-player first-person commute through an exploitative commercial network. Clock out, validate your transit, buy dinner, collect the 1,000* paycheck and reach the home gate.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Choose either title-screen button to enter. Use **WASD** to move, **mouse** to look, **E** to interact with doors, kiosks, and found messages, and **Esc** to release the mouse.

On touch devices, use the left pad to move, drag the right pad to look, and tap **INTERACT** to use nearby objects.

## Scores and Netlify

Runs award 10 points per second alive, 600 per mall item, 900 per hidden discovery, 1,200 for reaching the home layer, and 2,500 for getting home. At the end of a run, enter a handle to submit the score. The shared leaderboard uses a Netlify Function and the site-wide Netlify Blobs store, so entries persist across deploys.

The shared leaderboard requires a Netlify build deployment with Functions enabled. Deploy through Netlify's Git integration or Netlify CLI; a static drag-and-drop publish cannot run the leaderboard function. The function validates submissions, but browser-submitted scores are not cheat-proof.

## Current prototype

- A 21×21 3D maze with an outer service loop and randomized breaches, plus an enlarged fog-of-war map whose remembered corridors fade with distance and time. Objective markers remain visible through fog.
- A commute objective chain: clock out, validate the transit fare, collect milk and instant noodles, pass PayPath™'s CAPTCHA, and get home. The only required prize remains **1,000***.
- Optional discoveries include an abandoned chatroom, a broken virtual mall, a cached message from another runner, and a useless sponsored waiting room.
- The CookieCorp™ Auditor patrols, detects line of sight, intercepts routes, pursues, and searches after losing sight. Its body is a walking cookie mascot.
- Transit turnstiles, a noodle stall, a milk cooler, a payroll terminal, and a recognizable home door anchor the commute. Full-screen ad interruptions arrive at irregular intervals and use generated combinations of fake brands, campaign copy, static posters, subscription walls, CAPTCHA, lead forms, and multiplying virus windows. They interrupt play while the Auditor keeps moving; there are no ad barriers to walk into.
- The lead form is local only; it does not send or store an address. The Auditor keeps moving while the player is blocked in a modal.
- A procedural ambient drone, intermittent mechanical clanks, player and Auditor footsteps, proximity-based spatial scan cues, a restrained adaptive tension tone, flickering lights, system announcements, low-resolution textures, and CRT treatment.

The maze, Auditor, UI, textures, environment props, and encounter definitions live in separate modules so procedural layouts and additional entities can be added later.
