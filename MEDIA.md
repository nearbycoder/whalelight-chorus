# Credits and reuse

Whalelight Chorus is an original game by **NearbyCoder**. The story, interactive score, dialogue, illustrations and trailer were made for this project with OpenAI Codex, ImageGen and Sound. Mara Vale, Iona Vale and the trailer narrator are fictional roles. All three use synthetic voices.

## Game code and tools

The [MIT license](LICENSE) covers this project's code, including the Blood simulation, JavaScript, HTML, CSS, tests, site and editable capture and mixing tools. The compiled game includes runtime support from [Blood 0.0.24](https://github.com/anomalyco/blood). Its [MIT notice](docs/BLOOD-LICENSE.txt) is included here.

The development dependencies [Playwright](https://github.com/microsoft/playwright) and [axe-core](https://github.com/dequelabs/axe-core) use Apache 2.0 and MPL 2.0 respectively. The media build also uses external FFmpeg, libx264 and WebP tools. The game doesn't bundle or require those tools for playback.

## Art, sound, writing and footage

To the extent that NearbyCoder holds rights in them, the project's original art, original text and dramatic material, music, samples, performances, audiovisual edits, screenshots and footage are available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) ([legal code](https://creativecommons.org/licenses/by/4.0/legalcode)). This covers the original assets in `assets/art/`, `assets/mark.svg`, `assets/music/`, `assets/voices/`, `assets/fx/`, `trailer/audio/`, `media/` and `press/`. The in-game writing is also available under the MIT license with the source.

Credit the project and creator, link the license and original work, and indicate changes you make. For example, you can use this credit for unmodified captures.

> [Whalelight Chorus](https://github.com/nearbycoder/whalelight-chorus) by NearbyCoder. Art, music and voices made with OpenAI ImageGen and Sound. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The permission applies where rights exist. It makes no claim of exclusivity over generated material and grants no rights in third-party fonts, trademarks, identities, or the tools and models that produced the assets. No external music, recordings of actors, stock footage or game assets were imported.

## Provenance

- The [painting notes and prompts](docs/art-direction.md) explain how the cover set the direction for the scenery, separate body layers, atlas sheets, portraits and keepsakes. The whale, calf and reef swimmers have articulated parts. Ripples, lighting, projected caustics, plants' root threads and glints are drawn in the browser. The OpenGame Game UI Database was used for reference only.
- The [sound notes](docs/sound.md) identify each recording and describe the edit, sound design and mix. The released MP3s, the [dialogue](play/story.js) and the [mixer](play/sound.js) are sufficient to play and edit the score offline.
- All gallery images, the press clip and the trailer scenes came from playable reefs made with the shipped rules. The [trailer project](trailer/README.md) includes the capture recipes, original narration stems, timeline, camera moves, titles, mix and encode scripts. The poster is a frame of the finished title shot.

## Fonts

These locally hosted Latin WOFF2 files retain their own SIL Open Font License 1.1 notices. The original project links and copyright lines are in the license files.

| Family | Use | Source and license |
| --- | --- | --- |
| Fraunces | Upright and italic display lettering | [Google Fonts](https://fonts.google.com/specimen/Fraunces) · [Fraunces notice](assets/fonts/fraunces-OFL.txt) |
| Nunito Sans | Interface, controls and text | [Google Fonts](https://fonts.google.com/specimen/Nunito+Sans) · [Nunito Sans notice](assets/fonts/nunito-sans-OFL.txt) |
