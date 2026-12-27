# The sound of the reef

The player supplies the rhythm. The station supplies a low bed of music, and the reef answers on individual strings and bells. All source recordings used here are original Sound outputs. The published assets are edited, self-hosted recordings. You can replace a sample or re-cut the trailer with the files in the repository. No server, synthesis service, model access or voice profile is needed to play the game.

## Musical direction

| Piece | Recording | Length | Place in the story |
| --- | --- | --- | --- |
| Bellwater | [shallows.mp3](../assets/music/shallows.mp3) | 90 s | Soft piano and harp over an open, buoyant space for the first three depths |
| Under the Chart | [abyss.mp3](../assets/music/abyss.mp3) | 96 s | Darker bowed strings carry the descent from the Listening Well to the crossing |
| Homeward | [homeward.mp3](../assets/music/homeward.mp3) | 58 s | The return and the trailer. After the last phrase the aquarium opens back into Bellwater |

These are instrumental compositions generated for the game. The direction asked for plenty of space around a D major pentatonic palette, a clear tonal center and gentle dynamics. The music was trimmed and normalized to about −22 LUFS with a long fade at the end. The game crossfades between areas, and ducks the mix for each dispatch.

## Playing the corals

[Blood](../sim/garden.blood) assigns a note according to a coral's species and position, or a pitch chosen by the player. It sends arrivals to the [Web Audio mixer](../play/sound.js), including the source, echo and distance in hops. The mixer selects a recorded timbre and transposes its attack to the chosen note. Spatial pan follows the coral. Hand-played notes and the final call take precedence when many waves meet.

| Sound recording | Use |
| --- | --- |
| [Glass](../assets/fx/glass.mp3) | A clear struck bell for the rose bell and echo clam |
| [Harp](../assets/fx/harp.mp3) | Plucked answers from sun fans and wander shells |
| [Wood](../assets/fx/wood.mp3) | A warm wooden strike for sea prisms, ribbon kelp and knocks on the cup |
| [Current](../assets/fx/current.mp3) | A 36-second underwater ambience bed |
| [Whale song](../assets/fx/song.mp3) | A 13.1-second call. The two replies in the final performance use different parts of the recording |
| [Plant](../assets/fx/plant.mp3), [pop](../assets/fx/pop.mp3), [tide](../assets/fx/tide.mp3), [hatch](../assets/fx/hatch.mp3) | Four separate cuts from a Sound recording of bubbles, droplets, tiny splashes and the soft crack of a shell |

The runtime mixer caps overlapping background notes, shapes the gain of each sample, and has separate music, effects and speech controls before the master compressor. The browser waits for an interaction before starting audio. Gamepad-only browsers with stricter autoplay settings may require a tap or key for audio. All timing and story cues are also visible.

## Voices

- **Mara Vale** is the hydrophone operator on the night watch. Her lines have a close, unhurried delivery. Hear the [clean opening dispatch](../assets/voices/watch.mp3).
- **Iona Vale** is the cartographer heard on tape. Her lower, more measured register separates the past from the present.
- **The narrator** introduces the reef in the [gameplay trailer](../media/trailer-720.mp4). This third voice was directed separately for the timing and pace of the film.

The dialogue and captions are drawn from [the same script](../play/story.js). The 12 dispatches were cut from four longer readings, high-passed at 80 Hz, converted to mono and mastered near −18 LUFS at 48 kHz. The edit includes short edge fades and peak control before MP3 encoding. The logbook lets the player revisit every recording. No real person's voice was requested or cloned.

The [trailer project](../trailer/README.md) contains four cut narration stems and a separate mix. The [transcript](../media/transcript.txt) also describes the action. See [media credits](../MEDIA.md) for attribution and licensing.
