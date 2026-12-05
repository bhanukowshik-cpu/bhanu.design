# Golden Gate, 1:1 — art direction

The page answers one question: how did this bridge come to stand in the strait, from January 1933
to the morning of May 27, 1937? The build is the show. Every other choice (light, water, sound, type)
is there to make the build readable and real, then gets out of the way.

## 1. The look in one line

Documentary realism with a cinematographer's patience: a real place, real dimensions and real light,
filmed from where a person could have stood, with the type of a quiet museum caption.

## 2. Light and palette

Graded from the photographic references below, not invented.

| Element | Day (default) | Dusk | Night |
|---|---|---|---|
| Key light | Low afternoon sun from the south-west (Pacific side), about 30 degrees up, warm white `#FFE6C7` | Sun at the horizon, `#FF9A4F` | Moon-cool `#BFD2EE`, floodlit steel does the work |
| Sky | Pale coastal haze: zenith `#5D8DB8`, horizon `#D3E1E8` | Horizon `#F0A26A` under ink-blue zenith | `#04070F` with stars and the city glow low in the south |
| Water | Cool blue-grey: deep `#21465A`, sky sheen `#9DB7C6`, never turquoise | Copper sheen on slate | Near black with long reflections |
| Steel | International Orange `#F04A00` (the district's mix), primer grey during the build | Saturates and glows in the low sun | Floodlit, slightly emissive |
| Fog (Karl) | `#DCE3E6` banks, opaque at the water, thinning by deck height | Peach-grey | Blue-black |

Rules:
- The orange is the only saturated colour on screen. Everything else (hills, water, sky, UI) is
  desaturated so the steel carries the frame.
- Low sun, always: raking light shows the tower's stepped Art Deco lifts and the truss depth.
  A high noon sun flattens the bridge and is not used.
- Fog behaves like it does in the photographs: it enters from the ocean side, hugs the water,
  flows under the deck, and the towers rise out of it. It never becomes a grey wash over the whole frame.

## 3. Camera language

A 35–50 mm feel (vertical FOV 38–52 degrees), human vantage points, slow eased moves.

- **Named vantage points** instead of arbitrary orbit angles. Each chapter is filmed from a place
  people actually stand: Baker Beach (south-west, ocean side, low), Fort Point (under the south
  approach, looking up), Battery Spencer (Marin, high, bay side: the postcard view), Marin Headlands
  (higher, ocean side, wide), Vista Point / Marin shore (low, bay side), deck level, and water level
  for the piers. Plus two work-site shots that only a camera could take: on the catwalk at tower-top
  height, and under the deck as the steel hangs out.
- Heights read as human: water level 4–10 m for pier work, beach 6–20 m, headlands 120–250 m.
- Moves: 1.6 s eased fly between chapters (ease-in-out cubic), then a barely visible drift
  (the camera breathes, it does not spin). User drag always wins and cancels the move.
- Composition: horizon in the upper third, the subject of the chapter on a third line, the
  finished parts of the bridge as context, never centred dead-on except for opening day.

## 4. The build as events

Each chapter shows work happening, not a mesh scaling up:
- **Blasting the south pier's bedrock** — goldengate.org: divers "placed dynamite charges and removed
  loose material down to bedrock". Shown as a water column bursting up inside the fender ring, spray
  falling under gravity, a shock ring running out across the surface and foam that lingers and decays.
- **Towers** rise in visible lifts with a derrick working at the top of the steel.
- **Catwalks** strung tower to tower, then **spinning wheels** shuttle along them laying wire.
- **Deck** hangs out from both towers in balance, with the **safety net** slung beneath the work:
  a fine mesh in catenary sag, moving slightly in the wind.
- **February 17, 1937** is handled with restraint: no falling figures, no drama. A still, wide shot,
  a plain sentence, and the timeline pauses there a little longer.

## 5. Water

The strait is the stage. It must feel physical:
- Tidal current runs through the Gate (along the strait), and the small wave detail drifts with it.
- Each pier wears a foam collar and leaves a turbulent wake downstream.
- A freighter crosses under the main span with a true Kelvin wake (19.5 degree arms) and bow foam.
- Clicking the water drops a ripple ring; the blast uses the same ring-and-foam physics, scaled up.
- Fresnel, sun glitter and the bridge's shadow on the water stay.

## 6. Sound

Diegetic, never music. The bay is always there (surf, gulls, wind). The work you see is the work
you hear: hammers and derricks while steel goes up, the whir of spinning wheels, the blast, a crowd
on opening day. Closer camera = more detail; higher camera = more wind. A foghorn only when Fog is on.
Starts on the first gesture, with a visible Sound toggle.

## 7. Type and UI

Our own system, as on the home page: Zalando Sans for dates and titles (weight 430–500, tracking
−0.02 to −0.04 em at large sizes), Inter for body, sentence case everywhere, no letter-spaced caps,
no mono. Light frosted panels (white ~72 %, blur, hairline border, soft shadow) sitting on the
scene like museum captions. Ink `#181715`, greys `#3E3D3A / #686764 / #9A9995`. International Orange
only for progress, the active chapter and focus of attention. Every control has a name, a visible
focus ring, and works by keyboard. Nothing overflows at 375 px.

Copy rule: the date first, in full, then a short title, then one or two plain sentences of what
happened. Numbers only where the district or a primary source gives them.

## 8. Motion principles

- One thing moves at a time: when the camera flies, the card crossfades; when the card is still,
  the build moves.
- Ease-out for things arriving, ease-in-out for the camera, nothing bounces.
- Physical motion (water, spray, fog, net sway) is continuous and never loops visibly.

## 9. References (pages opened while writing this)

Interactive / WebGL benchmarks
- Igloo Inc case study, Awwwards — https://www.awwwards.com/igloo-inc-case-study.html
  Taking: sound effects synced to particle motion so interaction feels physical; art and code
  developed together in the browser; performance measured throughout.
- Lusion, about — https://lusion.co/about (Awwwards Site of the Year 2023 studio)
  Taking: design, motion and 3D as one production process; a plain play/mute control for sound.
- The Pudding — https://pudding.cool/
  Taking: the story is the data; plain, human sentences carrying numbers; interaction that
  explains rather than decorates.

History (facts on the cards come only from these)
- Golden Gate Bridge District, construction timeline —
  https://www.goldengate.org/bridge/history-research/bridge-construction/construction/
  Dates: Jan 5 1933 start; trestle 1,100 ft offshore; Aug 14 1933 freighter in fog; Dec 13 1933 gale;
  Marin tower from Nov 7 1933; SF fender Oct 24 1934, pier unwatered Nov 27 1934; SF tower Jan–Jun 1935;
  catwalk wires Aug 2–Sep 27 1935; cable spinning Oct 1935–May 1936; midspan joined Nov 18 1936;
  safety net saved 19 men; ten men died Feb 17 1937; eleven in total.
- Golden Gate Bridge District, Working under water — https://www.goldengate.org/exhibits/working-under-water/
  Divers to 110 ft placed dynamite charges and cleared loose material to bedrock for the south tower.
- Golden Gate Bridge District, design and construction stats —
  https://goldengate.org/bridge/history-research/statistics-data/design-construction-stats
  27,572 wires per main cable; 80,000 miles of wire in both; tower 746 ft (227 m) above water; main span 4,200 ft.
- PBS American Experience, Golden Gate timeline —
  https://www.pbs.org/wgbh/americanexperience/features/goldengate-timeline/
  Catwalk hung below each cable's position; the net; Irving Morrow's Art Deco lines and the colour;
  May 28 1937 opening to cars.
- History.com, Golden Gate Bridge opens —
  https://www.history.com/this-day-in-history/may-27/golden-gate-bridge-opens
  "some 200,000 bridge walkers" on Pedestrian Day, May 27 1937; cars the next day.

Photographic mood (what the light and fog should do)
- Wikimedia Commons, "Golden Gate Bridge, North view" (Battery Spencer, fog and evening sun, 24 Aug 2019) —
  https://commons.wikimedia.org/wiki/File:Golden_Gate_Bridge,_North_view.jpg
  Taking: the Battery Spencer vantage, low warm sun on the north tower, fog under the deck.
- QT Luong, Golden Gate Bridge in fog from Battery Spencer (large format) —
  https://terragalleria.com/pictures-subjects/fog/picture.fog.usca20486.html
  Taking: the fog as a layer below the towers, the towers rising out of it.
- NOAA photo library, north pier shrouded in fog —
  https://noaa.gov/media/56594
  Taking: water-level view where the pier base dissolves into fog; the camera height for pier chapters.

Facts softened or dropped
- "One of the first big jobs to require hard hats" was dropped: sources disagree on "first". The card
  says hard hats were required on the job.
- Cable spinning dated October 1935 – May 1936 (district) rather than November.
- The paint card does not claim when the final coat went on; it credits Morrow and the primer only.

## 10. As built (golden-gate.html)

Vantage map used by the chapters (+x Marin, −x San Francisco, +z Pacific, −z bay):
1 Marin Headlands (high, wide) · 2 Marin shore, water level · 3 Battery Spencer (bay side, backlit) ·
4 water level at the south pier (blast) · 5 above the fender · 6 Fort Point, looking up · 7 south tower top ·
8 along the cable · 9 under the deck (net) · 10 Battery Spencer, high · 11 Baker Beach, low and wide ·
12 ocean side near the Marin tower (paint frontier, front-lit) · 13 deck level (Pedestrian Day crowd).

The lens is shifted right on wide screens (up on phones) so every chapter's subject sits clear of the card.
During construction the steel wears red-lead primer (the colour Morrow took his cue from), and the
International Orange sweeps south to north in spring 1937.

Not done: a literal side-by-side of reference photographs against renders (the photographs were
studied on their pages, not downloaded).
