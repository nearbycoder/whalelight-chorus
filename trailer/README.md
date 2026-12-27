# Editing the gameplay trailer

The trailer follows a single wave from the first coral to a much larger reef. The film runs **56.5 seconds** at 30 fps. There are 1,695 frames and 15 shots, with stereo narration, music and effects.

[1080p master](../media/trailer.mp4) · [720p web copy](../media/trailer-720.mp4) · [English captions](../media/trailer.en.vtt) · [Transcript](../media/transcript.txt) · [Poster](../media/poster.jpg)

## Rebuild the edit

Use Node 22 or later, Playwright with Chromium, FFmpeg with libx264 and AAC, ffprobe, and the WebP command-line encoder `cwebp`. The repo already includes the game build. Run these commands from the repository root. Allow several GiB for the temporary frame sequences.

```sh
npm ci
npx playwright install chromium
node trailer/record.mjs
node trailer/record.mjs --stills hatch splitter move craft tape press call
node trailer/edit.mjs
node trailer/mix.mjs --stems
sh trailer/encode.sh
sh trailer/stills.sh
npm run media
```

The working directory defaults to `test-results/film`. Set `REEL` to an absolute temporary directory to move it. The build writes the release movies to `media/` and `press/`. The stills step writes the gallery and poster in `media/`. Keep those files under version control. Browser rasterization, codecs and fonts may vary slightly across platforms.

## Capture

1. [staging.mjs](staging.mjs) starts from a run earned with the WASM game. It stages the desired performance using normal actions such as moving corals, changing their species and grafting them. These are regular, validated game states.
2. [record.mjs](record.mjs) opens the real game in Chromium at 1280 × 720 logical pixels with a 2× display. It operates the menus and the water with browser input. The [test driver](../tests/driver.mjs) feeds the animation clock regular timestamps, so disk speed never affects the pace of a take. Every output frame is captured from the full page. Aquarium view is a player control. The game has no recording menu or built-in skip ahead.
3. While recording, the browser stays muted. The recordist observes the game's sound calls and writes instrument, timing, pitch, gain and pan beside the frames in `cues.json`. This lets the editor move sound with the same handles as picture.
4. To preview a take quickly, run `node trailer/record.mjs --look fan split` for lower-resolution sample frames. Use `node trailer/record.mjs fan split` to replace just those two full takes. The `--stills` option captures lossless PNGs at the marked frames.

## Picture and sound

[The timeline](timeline.mjs) is an editable list of frame numbers. Each row gives a start, take, first source frame, dissolve length, then one or two camera settings. A camera setting is the center in normalized coordinates followed by the zoom factor. [The editor](edit.mjs) applies the camera moves, dissolves and final lettering to the moving footage. Pass `--proof` to render selected frames to `proof/` before committing to a complete render.

[The mixer](mix.mjs) uses the same list of shots to align sample events. It combines the [Homeward cue](../assets/music/homeward.mp3), water and calls, recorded in-game effects and four original Sound narration cuts in [audio/](audio/). The voice stems are [north](audio/north.mp3), [dulse](audio/dulse.mp3), [garden](audio/garden.mp3) and [echo](audio/echo.mp3). The mix lowers music and effects under speech and rises into the whale's reply. `--stems` also writes the four buses for a new mix. Captions and transcript are hand-timed source files. Update both when changing narration or the timeline.

[encode.sh](encode.sh) creates fast-start H.264, 4:2:0 BT.709, with 48 kHz stereo AAC for both web versions. The `web` argument skips the press take. The `press` argument only makes [the clean 7-second clip](../press/gameplay.mp4), a silent, uninterrupted 1080p capture without editorial graphics. [stills.sh](stills.sh) encodes the seven gallery images and takes the poster from the title shot. The [integration guide](../docs/integration.md) includes timings for reuse.

[Game and media credits](../MEDIA.md)
