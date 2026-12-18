# TITAN Origins

The public site at / introduces Titan science and the procedural engine. Open /app for the mission console or /app?view=engine to fly directly to Aurelia.


## Token launch configuration (GitHub-managed)

The official Solana contract address, token ticker, Pump.fun URL and X profile are public
values stored in [public/token.mjs](public/token.mjs). No admin form or public write API exists.

Before announcing the launch, confirm the official token mint and its exact Pump.fun page.
Then, from a local checkout, run:

```bash
node scripts/configure-token.mjs --ca "YOUR_REAL_MAINNET_MINT" --pumpfun "https://pump.fun/coin/YOUR_REAL_MAINNET_MINT" --ticker "TITAN" --x "https://x.com/YOUR_OFFICIAL_PROFILE"
npm test
git add public/token.mjs
git commit -m "Configure official token launch"
git push origin main
```

Alternatively, edit those values directly in `public/token.mjs` on GitHub. Do not
leave example addresses or unverified links in the public configuration.

The CA is shown **in full** in the hero bar and its Copy CA button is enabled when
a syntactically valid public address is configured. The **GO TO PUMP.FUN** button
activates only if the Pump.fun URL refers to the same CA and the backend confirms
that the address is an initialized SPL token mint on Solana Mainnet using `/api/mint`.
Until then the buy link remains disabled rather than sending users to another token.

The Roadmap is accessible from the navigation and from the preview on the landing page.
Phase 3 (Science Lab) is the current stage; the Pump.fun release is an outstanding
milestone until the official contract and page are available. Roadmap milestones are
not financial promises or committed release dates.

## Running and testing

Use Node 22.13 or newer. Run npm ci, npm run build, npm test and npm start. Local development uses SQLite at http://localhost:3000. Use APP_ORIGIN for another origin. Render uses the existing DATABASE_URL and RENDER_EXTERNAL_URL. The deployment uses main and runs the build and unit tests before starting.

Run npm run smoke with Google Chrome installed. The suite starts a local server with isolated in-memory SQLite, uses a disposable Ed25519 key through a test Phantom provider and verifies the PNG dimensions. It never writes to the production database. npm audit checks the dependency tree.

## Controls

Use Universe Map for the wide view and the galaxy and center controls to approach the star. Press H in the explorer to toggle the panels. The selector switches systems. Bookmark a body with the star on its science card. Use Explore Titan or choose a destination. Drag to orbit, scroll or pinch to zoom and select a body on the canvas, list or minimap. The cockpit provides galaxy and system views, refocus, free flight, orbit lines, zoom, pause, days per second, fullscreen and a clean 3840 × 2160 export. In free flight drag to look, use WASD, Q/E and Shift or the zoom buttons to move. Explore returns to the console. Worlds opens seed entry, evolution, saving and gallery access.

The builder encodes radius, gravity, temperature, water, atmospheric density, composition, rings and a terrain key in a seed. Generation zero reproduces the chosen values. Evolution changes the generated climate and gravity. Classic seeds retain the original generator and weekly score. Custom systems and catalog models are excluded from weekly competition. Local objectives and the Pathfinder badge have no monetary value.

## Model and limitations

- Circular, coplanar, independent two-body orbits. With a in km, parent mass M in kg and G = 6.67430 × 10⁻²⁰ km³ kg⁻¹ s⁻², period P = 2π√(a³/GM) seconds and speed v = 2πa/P. Each orbital phase advances by 2πt/P. Moons use the current parent position and synchronous rotation. The procedural belt uses ten illustrative bands from 2.1 to 3.18 AU, using solar mass. Spin periods are separate from year lengths.
- Surface gravity is GM/R² divided by 9.80665 m/s². Aurelia derives mass from selected gravity and radius. Its legacy educational index subtracts 0.7 per kelvin from 288 K, 0.45 per water percentage point from 65, 20 per g from 1 and 0.3 per atmospheric index point from 75, rounded and floored at zero. Other generated rocky or oceanic bodies omit the density term. Airless satellites and gas giants score zero. No biological prediction is implied.
- The system fits a viewport through exaggerated radii and compressed orbital distances. The displayed telemetry uses physical units. Solar illumination and the nearest shadow caster use scene geometry, so eclipse timing and extent are illustrative. No ephemerides, gravitational perturbations or climate forecasting. See [catalog and asset credits](SOURCES.md) for coverage. Mapped worlds use color imagery. Procedural charts sample the shader field and heights are relative. Relief, clouds and water coverage are illustrative. At close range a denser mesh displaces terrain. The atmospheric shell integrates eight samples along a viewing ray.
- Requires WebGL 2 for simulation. Rendering is resolution capped, switches detail by distance, pauses hidden previews and limits simulation steps after stalls. At high speed a time step can skip short events. Static artwork is compressed, with generated originals up to approximately 2K, distinct from the 4K scene export. The trailer is an in-page animated sequence. The chemistry diagram is schematic.

## Scientific sources

- [Thelen et al., Detection of CH₂NH on Titan, The Astrophysical Journal Letters (2026)](https://doi.org/10.3847/2041-8213/aec21c) and [authors’ manuscript](https://arxiv.org/abs/2611.19063). The observation is a molecular detection, not a detection of life.
- [NASA Titan facts](https://science.nasa.gov/saturn/moons/titan/facts/) and [NASA TRAPPIST-1 e](https://science.nasa.gov/exoplanet-catalog/trappist-1-e/). The console separates reference facts from simulated views.

## Wallet and public configuration

Phantom signs a one-use challenge. The server verifies Ed25519 and sets an HTTP-only session cookie. No transaction or spending permission is requested. Configure verified public ca, ticker, buyUrl and xUrl in public/token.mjs on GitHub. Never add keys or secrets there. The complete configured address can be copied. Buying requires an HTTPS destination and a successful read-only [getAccountInfo](https://solana.com/developers/docs/rpc/http/getaccountinfo) check of an initialized token mint on Mainnet. This check is not an endorsement of a token or venue. Missing values keep those actions hidden. The daily session state lives in process memory.

## Artwork

Original environment plates, astronaut, vehicle and station are separate assets. Three.js renders the interactive scenes. The wordmark, icons and molecule diagram are code or vector assets. No mockup crops are included. Orbitron and Three.js are served locally from npm dependencies under their respective licenses.

## Expediciones cooperativas · beta

Consulta [controles, arquitectura, pruebas y límites de la rama](EXPEDITIONS.md). Selecciona Titán y pulsa **Expedition** para volar y aterrizar.
