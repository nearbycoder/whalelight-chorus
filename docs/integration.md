# Whalelight Chorus · Arcade and press guide

**Grow a reef that sings the last whale home.** Place one coral, bring two ripples into time and hatch Dulse, a tiny sea bunny who keeps the beat. Arrange a garden of living instruments while Mara, the night operator, follows a missing page in her mother's charts.

Dulse rhymes with *pulse*. For a short introduction, keep the reason for the missing page and the response to the final call a surprise.

## Public entry points

- [The homepage](https://nearbycoder.github.io/whalelight-chorus/) has a hidden whale. Ping the water, or send three pings with the button.
- [Play or continue](https://nearbycoder.github.io/whalelight-chorus/play/) opens the reef directly. [Start over](https://nearbycoder.github.io/whalelight-chorus/play/?new) asks a returning player to confirm and keeps a recovery copy. Link to the regular play URL by default.
- [Watch the film](https://nearbycoder.github.io/whalelight-chorus/#trailer) opens the inline player with English captions. Some browsers require a press of Play.
- [Source](https://github.com/nearbycoder/whalelight-chorus) · [Support NearbyCoder](https://buymeacoffee.com/nearbycoder) · [Credits and reuse](../MEDIA.md)

Use a top-level link to Play so the browser can use its existing local save and standard controller support. The game is single-player and requires no account. Players can export a reef to move it to another browser. It supports taps and clicks, hold-to-play, keyboard and a standard gamepad. Relaxed timing, individual volume controls, captions, reduced flashes and reduced motion are available from Pause.

## Data

Resolve relative file names against the manifest URL with `new URL(path, manifestURL)`. The project prefix is part of the path.

| File | Contents |
| --- | --- |
| [release.json](https://nearbycoder.github.io/whalelight-chorus/release.json) | Title, slug, play, repository, tagline, cover, seven real screenshots in story order, both movies, poster, English captions, transcript, clean voice preview with name and line, WASM path and named upgrade count |
| [upgrades.json](https://nearbycoder.github.io/whalelight-chorus/upgrades.json) | The 96 named discoveries taken from the game's own eight branches at build time. IDs have the form `paths-01`. Each is followed by its branch, name and effect. The 160 additional mastery levels are separate. |
| [guide-pairs.json](https://nearbycoder.github.io/whalelight-chorus/guide-pairs.json) | Exactly three tested pairs, each with a short title, two compatible catalog IDs and a tip. Across the gap is an early pairing. Double landing is a late-school trick. |

Use `voiceName` and `voiceText` alongside the [5.76-second voice clip](../assets/voices/watch.mp3). It's Mara Vale on the night watch, with no music or effects. Wait for an explicit press before playing it.

## Visuals

The [unlettered cover](../assets/art/whalelight.webp) is 1672 × 941. Keep the whale's eye and bell on the right in frame. Suggested alt text is “A blue whale with golden stars on her back leans close to the ripples of a glowing pink coral.”

All seven gallery images are 1920 × 1080 WebP captures. Place [the first hatch](../media/screenshots/01-dulse.webp) beside [the grown reef](../media/screenshots/06-chorus.webp) for a compact before-and-after pair.

| Screenshot | What it shows |
| --- | --- |
| [01 · Bellwater](../media/screenshots/01-dulse.webp) | Dulse hatching beside the first bell |
| [02 · Glass Narrows](../media/screenshots/02-prism.webp) | A sea prism splitting one ripple in two |
| [03 · The Listening Well](../media/screenshots/03-current.webp) | A shell moving with the new route drawn ahead |
| [04 · Side B](../media/screenshots/04-side-b.webp) | A map, Mara's notes and a recovered cassette |
| [05 · Willow pearl](../media/screenshots/05-willow.webp) | A graft that inherits clam and kelp behavior |
| [06 · The Sheltered Sea](../media/screenshots/06-chorus.webp) | A bright multi-habitat cascade with swimming conductors |
| [07 · Hush Harbour](../media/screenshots/07-harbour.webp) | The player's own reef during a playable phrase |

## Film and collection edit

[1080p](../media/trailer.mp4) and [720p](../media/trailer-720.mp4) are fast-start H.264 / AAC at 30 fps with common timing, 56.5 s. Use `trailer720` for the smaller version. Pair either with [the poster](../media/poster.jpg), [English WebVTT](../media/trailer.en.vtt) and [a descriptive transcript](../media/transcript.txt).

[press/gameplay.mp4](https://nearbycoder.github.io/whalelight-chorus/press/gameplay.mp4) is an additional silent, uninterrupted gameplay take. It runs 7.0 s at 1920 × 1080, 30 fps. It shows a well-grown reef with six conductors, a Chorus and four playable taps. There are no editorial overlays. The first 5.9 s work as a complete cut. Frame numbers below start at zero.

| Time | Frame | Action | Optional effect |
| --- | --- | --- | --- |
| 0.167 s | 5 | Chorus opens | [A soft wash](../assets/fx/tide.mp3) |
| 0.467 s | 14 | Sun fan | [Plucked harp](../assets/fx/harp.mp3) |
| 2.167 s | 65 | Ribbon kelp | [Wood](../assets/fx/wood.mp3) |
| 3.867 s | 116 | Wander shell | [Harp](../assets/fx/harp.mp3) |
| 5.567 s | 167 | Sea prism | [Wood](../assets/fx/wood.mp3) |

The [trailer recipe](../trailer/README.md) can reproduce this take with its complete timestamped effects sheet. Credit **Whalelight Chorus by NearbyCoder** and see the [media license](../MEDIA.md) for reuse.
