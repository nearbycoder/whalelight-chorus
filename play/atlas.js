// Text and art direction only. Prices, rules, ranks and previews come from the WASM.
export const species = [
  ['Rose bell','The first voice. A clear note that passes to the closest unlit coral.','#ff9299'],
  ['Sun fan','Holds a wave for an extra half second. The next coral gives 50% more light.','#ffc574'],
  ['Sea prism','Splits a ripple down two paths, each seeking a different coral.','#85eeff'],
  ['Echo clam','Stores a second note. It plays again 1.2 seconds later for half the harvest.','#d6acff'],
  ['Ribbon kelp','Bends the current toward another habitat and stretches its reach by 125.','#55efc3'],
  ['Wander shell','Leaps to a distant conductor. A swimmer arriving here plays an extra pulse.','#85bbff']
]
export const habitats = [
  ['Meadow','More plankton','#6bf6bd'], ['Lanterns','More light','#ffd885'], ['Sound','More song','#91c9ff']
]
export const companions = [
  ['Dulse','Sea bunny','A quiet beat. Dulse folds one ear down to hear the reef.'],
  ['Kite','Rosy seahorse','A nimble beat. A curled tail holds a map of the migration.'],
  ['Flicker','Moon jelly','A slow, generous beat. She carries sunrise in her bell.'],
  ['Loft','Star ray','A long stride. Every spot on his back is a reef he remembers.'],
  ['Knot','Baby octopus','A quick pair of hands. Knots eight little bows in the current.'],
  ['Thimble','Tide turtle','A slow, deep pulse. Counts years by the lights below.'],
  ['Mica','Pearl bunny','Dulse’s little cousin. Hums in the spaces between the beats.'],
  ['Blue','Dawn ray','The last to hatch. Wakes the anemones before first light.']
]
export const guests = [
  ['Old Glass',2,'Moon jelly','Plankton from every hit doubles.'],
  ['Atlas',8,'Star ray','Each coral can reach 110 farther.'],
  ['Juniper',9,'Tide turtle','Meals cost half as much.'],
  ['Marigold',10,'Octopus','Every fourth tap sends a second wave.'],
  ['The Pilot',11,'Sun rider','All waves make twice the light.']
]
export const branches = [
  ['Pulse','Play the beat','pulse','#ffabab','Manual light +6% per level',[
    ['Bright touch','Each tap now gives 3 extra light.'],
    ['Velvet rim','Widen the sync window by 0.15 seconds on each side.'],
    ['Counterpoint','Alternate between corals to double the light bonus for a sync.'],
    ['Second chance','Bank a missed beat every third sync. It protects your streak once.'],
    ['Gold seam','A perfect beat adds 10 light and 4 plankton. Aim at the bright ring.'],
    ['Catch the wave','Tap within 0.6 seconds of a relay landing to turn a miss into a sync.'],
    ['Triplet','Every third sync sends a second wave from the end of the path.'],
    ['Sweet rain','Every fifth sync feeds a growing coral for free.'],
    ['Long breath','Grow a streak up to 12 steps for +5% per step, up from 5.'],
    ['Wide duet','Sync across two habitats for a further 50% tap power.'],
    ['Afterglow','Breaking a streak now sets off a consolation wave from your previous coral.'],
    ['Heartlight','Perfect taps send a wave through every reachable coral, ignoring the chain limit.']
  ]],
  ['Paths','Build long chains','path','#8ce6ff','All reach +4 per level',[
    ['Silver thread','Extend all links from 260 to 310. See the new paths before placing.'],
    ['Stepping stones','Up to 5 corals can sing in one wave, up from 3.'],
    ['Close harmony','A link shorter than 170 gives 3 extra light at its destination.'],
    ['Wide net','Links longer than 210 gather 4 extra plankton each.'],
    ['Sky bridge','A wave can now pass through 8 corals.'],
    ['Border bloom','Crossing a habitat boundary gives the receiving coral 55% more light.'],
    ['Quiet cove','Short paths gather 2 plankton for each unused step at the last coral.'],
    ['Leap of light','A wave that runs out of neighbors can jump an extra 155 once.'],
    ['Three waters','Link all habitats to add 25 song. Once per 5 seconds, a non-Chorus chain also adds a charge.'],
    ['Forked spring','Every starting coral sends two paths, or an extra path for a prism.'],
    ['Long memory','Lift the chain limit from 8 to all 18 corals.'],
    ['Full circle','If the last coral can reach the first, its harvest doubles.']
  ]],
  ['Corals','Find new voices','coral','#ffe396','Specialty coral light +8% per level',[
    ['Sun fan','Grow fans. They delay a wave by 0.5 seconds and amplify the next note.'],
    ['Sea prism','Grow prisms. They send a wave down two paths at once.'],
    ['Echo clam','Grow clams. Their second note arrives 1.2 seconds later.'],
    ['Ribbon kelp','Grow kelp. It reaches 125 farther and bends paths into other habitats.'],
    ['Wander shell','Grow shells. They jump to conductors and echo when a swimmer arrives.'],
    ['Pleated sails','Fans amplify the next note by 100% instead of 50%.'],
    ['Trifold glass','Every prism now sends three branches instead of two.'],
    ['Double pearl','Clams answer a second time, 0.6 seconds after the first echo.'],
    ['Kelp forest','Each coral within 180 of kelp gains 65 reach, including the kelp.'],
    ['Bell garden','Rose bells surrounded by two or more close neighbors triple their own light.'],
    ['Many colors','Each different primary species on a wave adds 10% light to every hit.'],
    ['Sixfold dawn','With all six species planted, every sixth tap plays an extra wave of each kind.']
  ]],
  ['Nursery','Feed & crossbreed','leaf','#8af3cb','Each meal costs 3% less per level',[
    ['Soft mouths','Meals cost 25% less plankton. Feed a bud to make each future note worth more.'],
    ['Nurse fish','Feed the least grown coral every 14 seconds. Keep enough for the next planting.'],
    ['Salt pots','Raise corals to growth 4. Larger flowers make more light and song.'],
    ['Grafting','Give a growth 3 coral a second species. Both behaviors work together.'],
    ['Shared roots','Growing near a mature coral adds 35% light within a distance of 175.'],
    ['Self-seeding','Turn on automatic planting. A new rose bell grows in open water when you can afford it.'],
    ['Sun milk','Unlock growth 5 for every species.'],
    ['Twin coat','Grafted corals give 50% more light.'],
    ['Spawning bed','With two mature parents, every new coral starts at growth 2.'],
    ['Shared table','Nurse fish serve every 6 seconds, up from every 14.'],
    ['Heartwood','Unlock the final growth stage, 6.'],
    ['Wild garden','Turn on automatic grafting. Mature single corals take a complementary second species.']
  ]],
  ['School','Raise conductors','fish','#ffb5c7','Conductor harvest +7% per level',[
    ['Quick fins','Conductors play 2.5 seconds sooner each cycle.'],
    ['Home stone','Assign a conductor to stay on a favorite coral, or release it to roam.'],
    ['Jelly crèche','Open two more nests for Flicker and Loft. Syncs and school pulses warm their eggs.'],
    ['Wayfinders','Roaming conductors seek a new habitat after each pulse.'],
    ['Ferry lights','Each journey between different habitats brings 16 light and 6 plankton.'],
    ['Follow me','Teach a conductor to follow your last tap and play from there.'],
    ['Rock pools','Open two more nests for Knot and Thimble.'],
    ['Packed lunch','Every fourth journey feeds the receiving coral for free.'],
    ['Backbeat','A conductor playing within a second of your tap earns double.'],
    ['Twilight twins','Open the last two nests for Mica and Blue.'],
    ['Return ticket','Migrating conductors send an extra pulse from their destination.'],
    ['Pass the baton','Every move brings all other conductors 0.35 seconds closer to their next note.']
  ]],
  ['Tides','Tend the currents','tide','#9dc5ff','Tidal harvest +6% per level',[
    ['Spring tide','The flowing habitat now gives 50% extra light, up from 25%.'],
    ['Drowsy sea','While away, gather for up to 4 hours instead of 2, at a richer rate.'],
    ['Tide wheel','Turn the current to a different habitat yourself every 12 seconds.'],
    ['Lunar purse','Changing tide gives 15 light and 5 plankton per planted coral.'],
    ['Rainwheel','Every 14 seconds the tide pulses a coral in its habitat.'],
    ['North drift','Corals in the flowing habitat gain 65 reach.'],
    ['Mooring','Hold the tide over a favorite habitat until you release it.'],
    ['Swift flood','A tide turns every 20 seconds instead of 35.'],
    ['Long watch','Gather for up to 8 hours away. Increase the sleeping reef’s yield again.'],
    ['Undertow','Rainwheel plays in all three habitats at once.'],
    ['Slow river','While the tide is held, earn 2 song per coral every 5 seconds.'],
    ['Equinox','After each turn, the tide enriches all three habitats for 8 seconds.']
  ]],
  ['Guests','Welcome the wild','star','#ffe38f','Gifts and star light +10% per level',[
    ['Star shower','Drifting stars come every 23 seconds instead of 35, and are worth twice as much.'],
    ['Moon pier','Guests weave through the reef every 42 seconds instead of 60. The first may visit now.'],
    ['Silk net','Catch a drifting star automatically before it fades.'],
    ['Atlas rising','A giant star ray can visit. Welcome him for 110 extra reach.'],
    ['Moss garden','Invite a tide turtle into the rotation. Her blessing halves meal prices.'],
    ['Long visit','Guest blessings last 45 seconds instead of 25.'],
    ['Saffron ink','An octopus joins the rotation. Welcome her to send an extra wave every fourth tap.'],
    ['Lantern buoy','Call the next visitor early for 35 plankton.'],
    ['Welcome basket','Greeting a guest grants a gift of light for each conductor.'],
    ['Kindred','The school greets guests automatically when you have enough plankton.'],
    ['Golden rider','Invite the rare Pilot. He doubles all light from waves.'],
    ['Star council','Every visitor now grants all five blessings at once.']
  ]],
  ['Chorus','Play together','chorus','#dfbbff','Chorus wave power +12% per level',[
    ['Duet','Collect 6 charges, then release Chorus to play from two habitats at once.'],
    ['Sympathy','Charge from every third conductor beat as well as your own syncs.'],
    ['Third voice','Chorus now pulses from all three habitats.'],
    ['Pitch reed','Tune individual coral notes. Matching notes on a link grant 50% extra light.'],
    ['Deep refrain','Releasing Chorus adds 12 song per coral.'],
    ['On cue','Choose to let the reef release Chorus automatically at full charge.'],
    ['Long tail','After a Chorus all waves earn 50% more light for 9 seconds.'],
    ['Tremolo','Chorus plays a second time 1.7 seconds after release.'],
    ['Kitchen song','Each release brings the next automatic meal 5 seconds closer.'],
    ['Open invitation','Releasing Chorus draws the next unlocked guest immediately.'],
    ['Cathedral','During Chorus the wave can travel any distance between corals.'],
    ['Lullaby','Every Chorus feeds the smallest coral for free.']
  ]]
].map(([name,tag,icon,color,mastery,items])=>({name,tag,icon,color,mastery,items}))
export const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']
