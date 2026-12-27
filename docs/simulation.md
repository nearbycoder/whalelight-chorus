# Inside the reef

This document includes the rules of the final performance.

## Where the rules live

| Source | Responsibility |
| --- | --- |
| [package.blood](../sim/package.blood) | Pinned 0.0.24 library with no capabilities and a public `game_*` export surface |
| [layout](../sim/layout.blood) and [reef](../sim/reef.blood) | Word offsets, capacities, initialization, bounded counters and event queue |
| [bridge](../sim/bridge.blood) | Public actions, queries and 20 Hz step |
| [garden](../sim/garden.blood) | Placement, space, species pairs, growth, pitch, beds, rank gates and prices |
| [route](../sim/route.blood) | Read-only predictions, pulse graph, travel time and rewards on arrival |
| [rhythm](../sim/rhythm.blood) | Timing, streaks, Chorus, purchases, mastery and refunds |
| [school](../sim/school.blood) and [tide](../sim/tide.blood) | Eggs, conductor travel, feeding and helpers, tides, visitors and drift stars |
| [arrangements](../sim/arrangements.blood) | Songbook previews, checks for a single wave and one-time awards |
| [voyage](../sim/voyage.blood) | Goals, dives, the three soloists, responses, ending and aquarium variations |
| [persistence](../sim/persistence.blood) | Bounds, relations between fields, restore and capped offline awards |

[play/core.js](../play/core.js) provides the thin host wrapper. [play/atlas.js](../play/atlas.js), [play/pieces.js](../play/pieces.js) and [play/story.js](../play/story.js) contain display text. The rendering and input code asks the simulation for current prices, predicates, routes and effects. The browser owns the clock, artwork, sound, menus and storage.

## A wave

One world unit is independent of screen pixels. In the 900 × 520 score, habitats are 300 units wide. Portrait mode transposes the field. Rotating the device preserves neighbors, pitches, travel times and the selected habitat.

A hand pulse requests a breadth-first trace. Each coral is claimed once when its parent selects it, so two arms of a prism cannot both pay for the same destination. Range, jumps, bends, branching, swimmer positions and fan delay affect this graph. A route stores its root and ordered destinations along with parent indices, hops and arrival ticks. Up to 48 routes can remain in flight. Light, plankton and song are calculated when each note arrives. Clams can play additional notes. An active piece is judged on the original hand wave.

The planner temporarily substitutes a proposed species and position, computes the same trace and restores all persistent words. The Songbook can audition every possible start, or return the three checks for a single start. Pinning a score lets the player see how a proposed change would affect the result. The same trace drives the animated arrows, without the renderer choosing links.

## A call

The final call chooses three distinct corals from the current reef. A has played the most notes. B is a remaining coral high on the original score. C receives a score for distance from A and reach. The three phrases use A B, A C B, then C B C A. A repeat visit can exchange the latter two soloists. These are positions in this player's reef, so the pitches and timbres depend on what they planted and tuned.

A wrong note gives a hint and costs nothing. Each pause produces a whale answer. During the call, ordinary swimmers, tides, guest countdowns, helpers and resource payouts wait. The last reply opens the aquarium. A later call can be played again. Each aquarium variation compares new actions against a stored baseline and has its own wave bonus, badge and reward.

## ABI and saves

Instantiate the committed module with an empty import object. [The wrapper](../play/core.js) allocates a single aligned slice with the module's allocator. Its first arguments for slice-taking exports are the pointer and length in signed 32-bit words. The module uses 7,168 words. [Generated names](../play/fields.js) come from [layout.blood](../sim/layout.blood).

| Export | Contract |
| --- | --- |
| `game_size` / `game_init` | Get the word count and initialize an empty reef |
| `game_act` | Submit an action and up to three integers. A rejected action returns zero |
| `game_step` | Advance between 0 and 72,000 fixed ticks per call |
| `game_query` | Read a derived value or predicate. The host's `Q` table names each query |
| `game_trace` | Preview a position, species and graft. The transient trace holds the returned path |
| `game_audition` | Get a starting-coral bitset or the three checks for a selected coral |
| `game_restore` | Validate the persistent prefix and rebuild transient state |
| `game_rest` | Apply one capped absence, reporting actual seconds and credited amounts |

The simulation writes a 256-entry ring of events for the host. The active wave arena, beat timers and event queue are transient. No in-flight wave gets paid twice on reload. A call in progress can be started again on the same reef.

The [save adapter](../play/save.js) wraps the first 512 words with a format version, title, timestamp and a small checksum for accidental edits. File imports are limited to 32 KiB. A separate WASM instance checks the data before the player can replace the current reef. Branch costs must agree with spending, and bounds are checked before using references to corals, swimmers or species. This is a local single-player format that players can inspect and edit.

Ordinary saves rotate a backup. Restarts and imports preserve a separate recovery slot. Loading, resuming, hearing a recording and editing all use the same game actions and queries. Offline credit depends on school size, growth and Tides. Only the two spendable resources and total light earned increase. A long return shows the time away, credited time, cap and amounts.

## Change a rule

Edit the Blood rule and its descriptions together. Preserve existing branch order and rank IDs for published saves. Add a focused effect test alongside [the discovery probes](../tests/discoveries.test.mjs), then run `npm run build`, `npm test` and `npm run bench`. A change to the persistent layout calls for a format migration and explicit tests against earlier exports. [Testing notes](testing.md) cover the browser and deployment checks.
