export const radio = [
  ['watch',0,'Mara','I’m Mara, on the night watch. We lost the last whale at the reef.'],
  ['hatch',0,'Mara','There. Two little pulses, and something’s hatched!'],
  ['cup',1,'Mara','I know that rhythm. Mum used to tap it on my cup when the fog came in.'],
  ['east',2,'Mara','All the tracks turn east. But in Mum’s log, there’s a whole page missing.'],
  ['tape',3,'Mara','That click under the current… it’s the tape deck. Mum left a recording.'],
  ['charts',4,'Iona','Mara, if you’re playing this, you’ve found the gap in my charts.'],
  ['nursery',5,'Iona','I left it blank on purpose. It’s a nursery. The boats must go around.'],
  ['lost',5,'Mara','Oh, Mum. All those years, I thought you’d lost her.'],
  ['answer',6,'Iona','Two taps. Then leave her room to answer. You taught me that, little one.'],
  ['calf',7,'Mara','Here she comes. Oh, look… she’s got a calf!'],
  ['quiet',7,'Mara','That’s the bit we never wrote down. Sometimes the quiet is somebody listening.'],
  ['open',7,'Mara','Night watch, signing off. I’ll leave the channel open for you.']
].map(([file,depth,who,text])=>({file,depth,who,text}))

export const chapters = [
  {name:'Bellwater', m:12, title:'The night watch', short:'Wake the reef',
   line:'Even the lamp above the kettle is louder than the sea tonight.',
   body:'Mum worked this station for thirty years. Her charts show a river of whales crossing the shelf. One by one, the calls fell away. Tonight the last one turned back at the reef. I’m lowering the hydrophone. Will you try the bells?',
   guide:'Plant a rose bell, then tap it twice in rhythm. A little swimmer will keep time for you.'},
  {name:'The Ribbon Shelf', m:46, title:'The tin cup', short:'Follow the double knock',
   line:'Two taps, then a gap just big enough for a reply.',
   body:'Under Dulse’s new song I can hear two knocks on enamel. When I was little, Mum and I sat on opposite sides of the station wall during fog watch. We both had a spoon. I’ve still got mine.',
   guide:'Discover Silver thread and Stepping stones in Paths. Arrange four corals near one another and pulse from an end.'},
  {name:'Glass Narrows', m:113, title:'A missing page', short:'Light the narrows',
   line:'Every track turns east at the glass spires. Then the pencil stops.',
   body:'There’s a clean cut in the logbook. The paper hasn’t torn. I can see the impression of a spiral on the next sheet. It looks like a little ear. The old ferry lane runs straight through it.',
   guide:'Feed two corals to growth 3. Try a new species from Corals, or make room in the School for a third conductor.'},
  {name:'The Listening Well', m:224, title:'Side B', short:'Find the old receiver',
   line:'I pulled up the spare receiver and found a tape inside the float.',
   body:'The date is the last day Mum took a boat out. She’s labelled the two sides “What we heard” and “What we did”. My birthday picture is tucked in the case. I’m eight, and I’m wearing her headphones backwards.',
   guide:'Spread flowers into all three habitats. Watch for a visitor and welcome them with plankton.'},
  {name:'Indigo Vault', m:406, title:'The cartographer', short:'Carry the recording',
   line:'The motor turns twice before I hear her take a breath.',
   body:'I haven’t heard Mum’s voice since the winter we buried her. On the tape she’s tapping a pencil against the glass. The same two knocks. Beyond her, far down in the water, a much smaller sound answers.',
   guide:'Unlock Duet in Chorus. Charge it with syncs, then set it free. Grow a hybrid, build a long path or raise a large school.'},
  {name:'The Sheltered Sea', m:518, title:'The blank on the chart', short:'Make a safe passage',
   line:'A chart with a blank space can keep a whole family safe.',
   body:'I spent years trying to fill in the gap that ended Mum’s career. She kept the ferry company from cutting through the calving ground. I’ve called the bridge. The boats are taking the long way tonight.',
   guide:'Raise five corals and bring three to growth 3. Their music will guide the last crossing.'},
  {name:'Hush Harbour', m:610, title:'Room for an answer', short:'Play the call',
   line:'Our first love song was two spoons and a wall.',
   body:'On the last inch of tape, I hear my own little voice. “Wait, Mum. If we keep knocking, she can’t knock back.” I’ve put the spoon down. Three voices from your reef are ready.',
   guide:'Follow the lit coral for three short phrases. Leave a little silence between them. Take all the time you need.'},
  {name:'Open Water', m:0, title:'A line left open', short:'Keep the channel open',
   line:'At dawn there are two breaths on the surface.',
   body:'The calf misses a beat and her mother waits. I understand the little spiral now. I’ve put the blank page back into the book. In one corner I drew an ear. The rest I’ve left for them.',
   guide:'Your reef keeps growing. Try a different current, discover all fifteen pairings, or call the family again.'}
]
export const variations = [
  ['High choir','Release Chorus three times','Chorus waves give double light.'],
  ['Daybreak','Play 12 new syncs','Your hand-played waves give double light.'],
  ['Glass tide','Send 8 waves across all three habitats','Links across habitats give double light.'],
  ['Moon pool','Make 30 school journeys','Conductor waves give double light.']
]
export const badges = ['The open channel','Morning keeper','Glass cartographer','Night swimmer']
export const lineageNames = ['Blushing sail','Cherry glass','Porcelain rose','Ribbon dancer','Spiral bloom','Sunglass','Golden ear','Harvest sail','Sundial','Moon mirror','Sea lantern','Star spiral','Willow pearl','Tidal clock','Fiddlehead']
export const nameOfPair=(a,b)=>{if(a>b)[a,b]=[b,a];return a*(11-a)/2+b-a-1}
export const scale=['D4','E4','F♯4','A4','B4','D5','E5','F♯5','A5','B5']
