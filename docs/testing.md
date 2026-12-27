# Verification and pacing

The simulation is deterministic. Tests use the same `play/game.wasm`, in-game prices and action entry points as the site. No test menu, query-string currency or time multiplier is present in the player.

## Fast checks

From the repository root with Node 22 or newer, run the following.

```sh
npm test
npm run bench
npm run check-site
```

- [Discovery probes](../tests/discoveries.test.mjs) register one behavior check per named rank. The suite fails if any of the 96 ranks are missing or checked twice. The [combo tests](../tests/pairs.test.mjs) play each pair on a single reef with both abilities active.
- [Voyage tests](../tests/voyage.test.mjs) include four full strategies, upgrades through all 160 additional mastery purchases, refunds, all 15 crosses, a grid of 266 first planting positions, exact route predictions, timing, the final call and variations.
- [Songbook tests](../tests/pieces.test.mjs) include productive arrangements for all 12 pieces, negative cases and single-payment checks.
- [Save tests](../tests/save.test.mjs) round-trip real reefs and check rejected imports, corrupted slots, storage refusal, stale writers, offline credits and caps. [Release tests](../tests/release.test.mjs) compare the upgrade catalog and metadata with the source, resolve project links and match the spoken captions with the transcript.
- [The deployment check](../tests/deployment.mjs) fetches the entry points and every game and media asset from a temporary loopback server. It compares bytes and content types, checks partial video requests, downloads and instantiates the module, and hatches the first conductor.

## Pacing runs

[The benchmark](../tests/voyage.mjs) uses four automatic players with different purchase orders, decision intervals and hand rhythms. Every row starts with no coral, no light and no plankton. These are simulated game times, rounded for readability. A person can take longer to read the recordings, experiment or wait between actions. No run uses offline credit or optional Songbook rewards.

| Strategy | Dulse | First upgrade | Nurse fish | Finish story | One study complete | All 96 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Paths, alternating starts | 4.4 s | 17.4 s | 2m 00s | 27m 56s | 29m 08s | 32m 55s |
| Nursery, relaxed timing | 4.4 s | 25.4 s | 1m 28s | 34m 36s | 36m 00s | 40m 12s |
| School, sparse taps | 4.4 s | 42.9 s | 2m 49s | 46m 33s | 48m 11s | 57m 55s |
| Virtuoso, on the beat | 4.8 s | 12.5 s | 55 s | 20m 37s | 21m 38s | 24m 47s |

The first conductor already pulses automatically before Nurse fish starts feeding. The UI campaigns buy Sun fan at roughly 21–22 seconds. The two extreme benchmark styles fall on either side of the intended 15–40 second first-upgrade range.

## Browser checks

```sh
npm ci
npx playwright install chromium firefox webkit
npm run browser
npm run accessibility
npm run campaigns
ENGINE=webkit npm run campaigns
ENGINE=firefox npm run campaigns
npm run site
npm run site -- chromium webkit firefox full-video
npm run site -- chromium audio-files full-hd press
```

An installed Chrome browser can also run `ENGINE=chrome npm run campaigns` and `npm run site -- chrome`. To run a single control method, append, for example, `-- phone` to the campaigns command. To run a subset of checks, try `npm run browser -- webkit archive rest rehearsal`.

- [Browser suites](../tests/browser.mjs) exercise 19 viewport sizes, orientation, corner taps during captions, dragging and swaps, holding a key in the shop, controller input and disconnect, Songbook, a failed or abandoned call, save files and recovery, storage quota failure, two tabs, visibility suspension, later artwork, and speech ducking. The audible checks inspect the real Web Audio graph and sample its output after a user gesture. They also verify the muted path.
- [Accessibility checks](../tests/accessibility.mjs) scan the homepage, a new reef and a developed reef across 21 sizes, then check controls during actual interactions. They run axe-core and read computed names for changing resource totals, the depth, captions, sound and the player at both resolutions. The other scans cover the menus, logs, finale and aquarium. Findings that need human review are reported separately. In particular, axe cannot resolve all contrast over a canvas, painting or gradient. The suite cannot certify access with every screen reader.
- [Campaigns](../tests/controls.mjs) begin with a fresh browser context. Each uses one input method to hatch, buy, plant, feed, follow the map, play the final call, open credits and finish a postgame variation. The driver advances frame timestamps in bounded steps to cover a whole run without waiting in real time. It reads the ordinary local save. It never writes game progress.
- [Site checks](../tests/site.mjs) cover 19 layouts, secrets, screenshot navigation, resume and restart links, voice playback, controller navigation and the actual player. They switch resolution while both paused and playing, verify representative caption cues, seek and play to the end. The optional `full-video` and `full-hd` tests play through at natural speed and check every cue, with the latter using the direct trailer link. The `press` test plays the silent take and `audio-files` checks every game recording for audible samples using the browser decoder.
- Playback and frame rates depend on hardware and the browser's codecs. The release checks used macOS with Playwright Chromium, Firefox, WebKit and installed Chrome. Phone and tablet sizes, orientation, touch, gamepad input, visibility and elapsed time are emulated. Chromium uses the touch protocol for holds. Other engines repeat taps. WebKit is an engine test, and these runs do not certify physical Safari devices, gamepads or speakers.

## Media, clean build and deployment

`npm run media` uses ffprobe and FFmpeg to decode all shipped pictures and audio, check audio levels, validate AAC, dimensions, color format, durations, rates, fast-start metadata and frame counts, and count unique frames in the silent press clip. See [the editing workflow](../trailer/README.md).

In a fresh clone, with Blood 0.0.24 and the same LLVM toolchain available, use these commands.

```sh
npm ci
npm run build
git diff --exit-code
npm test
npm run check-site
```

To check an already deployed copy against the local checkout, use the complete Pages URL. These are read-only network checks. Gameplay and save operations stay in isolated browser contexts.

```sh
export BASE=https://nearbycoder.github.io/whalelight-chorus/
npm run check-site
npm run site -- chromium full-video full-hd press audio-files resume secrets gallery
npm run accessibility -- chromium
npm run browser -- chromium audio-touch audio-mouse muted
npm run campaigns -- mouse
```

GitHub Pages labels MP3 files `audio/mp3`, while the local server uses `audio/mpeg`. The deployment check accepts both and compares each recording byte for byte. The two live audio tests inspect the playing game, including speech ducking, mute and the pause menu.
