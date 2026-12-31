# Whalelight Chorus

**Grow a reef that sings the last whale home.** A free, single-player musical incremental game by NearbyCoder, built in [Blood](https://blood-lang.org/) and WebAssembly.

[Play or continue](https://nearbycoder.github.io/whalelight-chorus/play/) · [Watch the narrated trailer](https://nearbycoder.github.io/whalelight-chorus/#trailer) · [Explore the reef](https://nearbycoder.github.io/whalelight-chorus/) · [Support NearbyCoder](https://buymeacoffee.com/nearbycoder)

[![A grown reef lights up with a Chorus in the Sheltered Sea](media/screenshots/06-chorus.webp)](https://nearbycoder.github.io/whalelight-chorus/play/)

## Your first minute

1. Place a rose bell anywhere. Tap it to send a ripple. Tap again as the rings meet, about 1.7 seconds later. You can also hold the bell to keep time.
2. Meet Dulse, a sea bunny who conducts a pulse of her own. The first duet earns enough plankton for another coral. Select **Plant**, preview the dotted path and press **Place**.
3. Spend light in **Grow**. A Sun fan holds the wave half a second and makes the next voice stronger. Use **Care** to change an existing flower for free. Try moving the fan to the start of a chain.
4. Select the depth name for Mara's map and goals. Once the song and tasks are complete, follow the whale. The reef travels with you.

If you prefer to listen, set **Relaxed timing** in Pause → Settings. Every beat has a visual cue and missed notes cost nothing. On the homepage, ping the water to find a little secret.

## What grows

- Arrange up to 18 coral voices in three habitats. Follow branching paths, tune matching notes, crossbreed 15 hybrids, and anchor or release a school of eight conductors. Welcome five returning visitors.
- Discover **96 named upgrades**, twelve in each of Pulse, Paths, Corals, Nursery, School, Tides, Guests and Chorus. Open any branch to see the cost, effect and requirements. Seven helpers can automate feeding, planting, grafting, Chorus, drift stars, greetings and tide pulses.
- Play 12 optional Songbook pieces. Each asks for three conditions in one wave. Pin a piece to see which starting corals will perform it. Changes to your arrangement update the preview.
- Follow seven depths of a family mystery. The last performance uses three corals chosen from your actual reef. After the ending, keep the aquarium, try four rotating studies, collect missing entries and pursue **20 extra mastery levels per branch**.

[Read the controls and keeper's guide](docs/controls.md) · [Browse the upgrade catalog](upgrades.json) · [Try three pairs](guide-pairs.json)

## Controls at a glance

| Action | Mouse or touch | Keyboard | Standard gamepad |
| --- | --- | --- | --- |
| Play or confirm | Tap, click or hold | Space or Enter | A |
| Choose or aim | Point or tap | Arrows, Shift for fine movement | D-pad or left stick, LT for fine movement |
| Plant, move, tend | Dock buttons, optional drag | 1 to 4 | RT cycles tools |
| Shop and journal | Grow, Log | 5, 6 | Y, View |
| Chorus or suggest a spot | Chorus button or pin | C or Tab to the pin | X |
| Focus controls | Tap or click | Tab or Shift + Tab | RB or LB |
| Back, pause | Back, close or pause | Escape | B or Menu |

Audio starts after a gesture. Pause → Settings has separate music, effects and speech levels, captions, high contrast, reduced motion, reduced flashes and rendering quality.

## Saving and trying things

A reef autosaves locally. There is no account, tracking or cloud sync. Use **Pause → Your saves** to export a JSON file, import a validated file or restart. A separate recovery slot holds the reef replaced by an import, restore or restart. You can also [request a restart](https://nearbycoder.github.io/whalelight-chorus/play/?new) from the homepage. A returning player gets a confirmation first.

Undo rewinds to just before an edit, including intervening earnings. Grow can refund one branch, or all branches via Automation. The confirmation explains what changes. Hidden tabs suspend live simulation and audio. When you come back, your school can bring light and plankton from up to two hours away, extended to four and then eight by Tides. Your saves shows the exact rate and cap. No unattended story choices, purchases or spending occur.

## Run locally

With Node.js 22 or later, clone the repository and run the included static server.

```sh
git clone https://github.com/nearbycoder/whalelight-chorus.git
cd whalelight-chorus
npm start
```

Open [the local site](http://127.0.0.1:41783/whalelight-chorus/) or [play directly](http://127.0.0.1:41783/whalelight-chorus/play/). Set `PORT` to change the port. The playable WASM and all media are committed. Serving the game requires no npm packages. Use HTTP or HTTPS so the browser can load modules, WebAssembly and media.

## Build the simulation

Install [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) with a WebAssembly-capable LLVM Clang and `wasm-ld`. The build checks the version. It looks in `~/.blood/toolchains/v0.0.28/blood` and then on PATH. You can set `BLOOD`, `BLOOD_CC` and `BLOOD_WASM_LD` to absolute executable paths. On Apple Silicon the script also looks for Homebrew LLVM and LLD, preferring version 22.

```sh
npm run build
npm test
npm run bench
npm run check-site
```

[The build](scripts/build.sh) generates [JS field offsets](play/fields.js) from [the Blood layout](sim/layout.blood) and [the upgrade catalog](upgrades.json) from [the shop text](play/atlas.js). In `sim/` it builds the freestanding library with `blood build sim --emit cdylib --target wasm32-unknown-unknown --opt 2 -o ../play/game.wasm`. The default compiler cache is temporary and outside the checkout. No gameplay server is involved.

[Blood source](sim/) owns the 20 Hz simulation, routes and previews, notes, timing, egg warmth, migrations, visitors, accounting, upgrades, automation, story gates, final score, save validation and offline yield. The [browser bridge](play/core.js) passes actions to that module and reads state and events. Canvas, DOM, Web Audio, the clock, input, captions and storage live in [play/](play/). See the [simulation notes](docs/simulation.md) for the ABI and extension points.

## Test and publish

```sh
npm ci
npx playwright install chromium firefox webkit
npm run browser
npm run accessibility
npm run campaigns
npm run site
npm run site -- chromium full-video
npm run media
```

The last check needs FFmpeg and ffprobe. [Testing and pacing notes](docs/testing.md) describe browser profiles, virtual clocks, input emulation, limitations and the optional live deployment check.

GitHub Pages serves the root of `main` with [Jekyll processing disabled](.nojekyll). Commit the generated WASM, field offsets and catalog alongside source changes. Keep URLs relative to the project. The Pages publication does not compile code or invoke media generators.

## Media and licensing

[Press guide](docs/integration.md) · [Release manifest](release.json) · [Trailer sources](trailer/README.md) · [Art direction and prompts](docs/art-direction.md) · [Sound notes](docs/sound.md) · [English transcript](media/transcript.txt)

Code is [MIT licensed](LICENSE). Original media is offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where rights permit. See [credits, provenance and exceptions](MEDIA.md), including the Blood runtime notice and the fonts' SIL Open Font License.
