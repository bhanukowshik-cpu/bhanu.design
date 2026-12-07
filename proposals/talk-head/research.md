# Pixel talking head: behaviour spec (research)

A 16×16 face on a canvas, driven only by live loudness (0..1). The aim is the calm, "someone is there" feel of Memoji, not a bouncing mascot.

Tags: **[S]** has a cited source (numbered at the bottom). **[J]** is a judgement call to tune by eye.

---

## 1. What Memoji actually tracks, and the subset we need

ARKit face tracking gives two things per frame. The first is a head **transform** (position and rotation) [1]. The second is a dictionary of about **52 blend-shape coefficients (0..1)** [2][3]. Examples are `eyeBlinkL/R`, `jawOpen`, `mouthClose`, `mouthFunnel`, `mouthPucker`, `mouthSmileL/R`, `browInnerUp`, `browOuterUpL/R`, `browDownL/R`, `cheekSquintL/R`, `eyeSquintL/R` and `eyeLookIn/Out/Up/Down`. Memoji feels natural because it plays all of these at once, with small amplitudes.

At 16 px most of the set collapses. We drive **9 channels**:

| Channel | ARKit analogue | Pixel expression |
|---|---|---|
| `yaw` | transform | features shift ±1 px horizontally; the outline stays put |
| `pitch` | transform | features shift ±1 px vertically |
| `roll` | transform | row-shear of 0 or ±1 px (≈±7°) |
| `blink` | eyeBlinkL/R | eye 2 px → 1 px → 0 px (a closed line) |
| `gazeX/Y` | eyeLook* | pupil moves 1 px inside the eye |
| `brow` | browInnerUp / browDown | brow row moves ±1 px |
| `jaw` | jawOpen | mouth sprite X/B/C/D (§3) |
| `smile` | mouthSmile + cheekSquint | mouth corners +1 px, cheek pixel, eye 1 px narrower |
| `bob` | (breathing) | whole head 0 / +1 px |

---

## 2. Behaviour table

| State | Head pose | Eyes | Brows | Mouth | Timing |
|---|---|---|---|---|---|
| **Idle / waiting** | Slow noise drift: yaw ±4°, pitch ±3°, roll ±2° [J, from 6] | Mutual gaze about 70%. A glance away every 3–6 s, held 0.4–1 s [J, 8] | Neutral | X (rest) | Blink mean 4 s, random 0–2× [S 6][S 4] |
| **Listening** (user talks) | Lean-in: pitch +2° down. **Curious tilt**: roll to 1 px shear, held 1.5–3 s, at most once per 8 s [J] | Mutual gaze 75–85%; listeners look more than speakers [S 7][S 8] | `browInnerUp` +1 px on tilt onset | X; a slight smile after laughs | Head is mostly still: about 13% of frames move [S 9]. Backchannel nod 1 per 4–8 s (pitch 3–5°, 350–500 ms, slow <1.5 Hz) [S 10 / J] |
| **Thinking** (gap before a reply) | Yaw 6–8° and pitch up 3° (up-and-away) [J, 11] | **Gaze aversion**: pupils up-side 1 px for 0.6–1.5 s [S 11, 12] | One brow +1 px, or brow down 1 px | X, or B (pressed) | Enter on silence > 400 ms after user speech; leave when TTS starts [J] |
| **Speaking** | Moving about 90% of frames [S 9]. Beat nods on loudness peaks (pitch dip 3–5°, 250–400 ms); amplitude scales with loudness [S 9, 13]. Phrase-end settle: small down-nod plus a blink | Look away at turn start (0.5–1 s), then mutual gaze about 50–60% with glances off every 2–4 s [S 8, 11 / J] | Brow +1 px on the loudest peak of a phrase (emphasis) | Loudness → X/B/C/D (§3) | Blinks rise to about 26/min (mean interval 2.3 s), biased to pauses [S 5, 14] |
| **Smile / warm** | Roll 1 px toward viewer, pitch 0 | Eyes 1 px narrower (AU6 / cheekSquint) | Neutral or +1 px | Corners +1 px (AU12) | Ease in 200 ms, hold ≥ 1.5 s [J]. Smile is AU12; Duchenne is AU6 + AU12 [S 15] |
| **Laugh** | Pitch back 4–6°, 2–3 quick bobs at about 4 Hz [J] | Eyes closed to a ∩ arc (max AU6) | +1 px | D with corners up | 600–1200 ms, then decay to Smile [J] |
| **Interest / surprise** | Pitch back 2°, roll 0 | Eye +1 px taller (AU5) | +1 px (AU1 + AU2) [S 15] | B or C | Onset fast (≈120 ms), hold ≤ 800 ms [J] |

---

## 3. Lip-sync from loudness only

**Background.** Rhubarb's shapes are A (pressed, M/B/P), B (slightly open, clenched teeth), C (open), D (wide), E (slightly rounded), F (pucker), G (F/V), H (L) and X (relaxed rest). The six basic shapes are A–F [S 16]. Duolingo uses 20+ visemes per character and drives them from phoneme timings in a Rive state machine [S 17]. Without phonemes, use **jaw only**. Live2D's own volume lip-sync is just `mouth = volume × 0.8` [S 18]. VTube Studio warns that heavier smoothing means more lag [S 19].

**Use 4 shapes:** X (closed, relaxed), B (1 px slit), C (2 px open), D (3 px open, wide). A is reserved for "pressed" during Thinking.

**Why it looks flappy:** the mouth follows every 16 ms wiggle, never closes in short gaps, and switches shape faster than syllables happen. Speech syllables arrive at about 4–5 Hz [J], so no shape should last under about 60–80 ms.

```js
// per animation frame (dt ms), loud = RMS 0..1 from AnalyserNode
const GATE_ON = 0.06, GATE_OFF = 0.04;    // hysteresis noise gate        [J]
const ATTACK = 35, RELEASE = 110;         // ms envelope time constants   [J]
const MIN_HOLD = 70;                      // ms minimum shape duration    [J]
const SILENCE_CLOSE = 120;                // ms below gate -> force X     [J]
const LEVELS = [0.10, 0.30, 0.55];        // B / C / D thresholds on env  [J]
const HYST = 0.04;                        // must clear threshold by this [J]

loud = Math.min(1, Math.pow(loud * gain, 0.6));      // perceptual curve + auto-gain
const tau = loud > env ? ATTACK : RELEASE;
env += (loud - env) * (1 - Math.exp(-dt / tau));     // fast attack, slower release

gateOpen = gateOpen ? env > GATE_OFF : env > GATE_ON;
silentMs = gateOpen ? 0 : silentMs + dt;

let target = 0;                                       // 0=X 1=B 2=C 3=D
if (gateOpen) for (let i = 0; i < 3; i++)
  if (env > LEVELS[i] + (i + 1 > shape ? HYST : -HYST)) target = i + 1;
if (silentMs > SILENCE_CLOSE) target = 0;             // hold closed in pauses

holdMs += dt;
if (target !== shape && holdMs >= MIN_HOLD) {
  // never jump X<->D directly: step through C (Rhubarb uses C as the in-between [16])
  shape += Math.sign(target - shape) * (Math.abs(target - shape) > 2 ? 2 : Math.abs(target - shape));
  holdMs = 0;
}

// auto-gain: track a slow peak (decay ~2 s) so quiet and loud voices both reach D
peak = Math.max(loud, peak * Math.exp(-dt / 2000)); gain = clamp(0.5 / peak, 1, 4);

// side channel: env peaks drive head beats
if (env - prevEnv > 0.12 && sinceBeat > 600) triggerBeatNod(env);   // [J]
```

Notes:
- Choose shape **D only on the top 10–15% of loudness**. A mouth that is always wide reads as shouting [J].
- *Optional* rounded shape: if the spectral centroid is low and loudness is in the mid range, swap C for E/F (O/OO). It is cheap and adds variety [J].
- Audio playback can't be delayed in a live call, so keep the attack short. Lag of about 50 ms or more starts to look dubbed [J].

---

## 4. Eyes: numeric defaults

| Parameter | Value | Tag |
|---|---|---|
| Blink rate, rest | 17 / min | S [5] |
| Blink rate, conversation | 26 / min (rest → talk roughly ×1.5–2) | S [5] |
| Blink duration (full) | 100–400 ms; typical ≈ 150–300 ms | S [20] |
| Pixel blink frames | half (40 ms) → closed (60 ms) → half (60 ms) → open. Total ≈ 160 ms; closing is faster than opening | J (asymmetry: [20]) |
| Interval randomisation | uniform 0–2× mean (Live2D); also insert 10–15% double blinks | S [4] / J |
| Listener "got it" blink | long blink ≈ 600 ms with a nod; normal ≈ 200 ms | S [14] |
| Blink placement | prefer pauses, phrase ends and gaze shifts (a blink with every saccade over 1 px) | S [21] / J |
| Speaker gaze at listener | 20–65% of time | S [8] |
| Listener gaze at speaker | 30–80% of time | S [8] |
| Mutual-gaze bout | ≈ 2.2 s mean | S [8] |
| Saccade | instant (≤ 1 frame) 1 px pupil jump; never tween pupils | J ([12] models saccades as very fast) |

---

## 5. Head motion and easing

- **Idle drift** uses the Live2D default "breath" sines: AngleX peak 15 / period 6.53, AngleY 8 / 3.53, AngleZ 10 / 5.53, Breath 0.5 / 3.23, each at weight 0.5 [S 6]. The periods are deliberately non-harmonic, so the motion never visibly loops. Replace the sines with 1D Perlin noise at the same rates for "continuous, non-repetitive motion" [S 22]. At 16 px this quantises to ±1 px shifts, which flip about every 1–3 s.
- **Beat nod:** down over 120 ms (ease-out), back over 250 ms (ease-in-out). **No overshoot** on the head [J]. Allow at most one overshoot frame on Laugh only.
- **Listener tilt:** ease in over 300 ms, hold, ease out over 400 ms. On a pixel grid this is just 0 → 1 px shear → 0 at frame boundaries, timed so the step lands on the ease midpoint [J].
- **Limit simultaneous motions.** At most **2 of {head step, gaze shift, brow, blink} start in any 150 ms window**, except the blink + saccade pairing, which is natural [J]. This, plus random timing, is the main difference between calm and twitchy. It applies Disney's *slow in/slow out*, *secondary action* and *timing* subtly, and skips *squash and stretch* and *exaggeration* [S 23].
- **Calm vs bouncy:** randomise every interval by ±30–50%. Keep head amplitude ≤ 1 px except during laughs. Let the mouth be the only fast-moving element [J].

---

## 6. Pixel-art implementation (16 wide)

**Layout (suggested, J):** rows 0–2 hair, 3 brows, 5–6 eyes (2×2 each, at x = 4–5 and 10–11), 7 cheeks, 10–12 mouth (4–6 px wide, centred), 13–15 chin and neck. Draw the face as **layers**: outline/hair, brows, eyes, pupils, cheeks, mouth. Each layer gets its own integer offset.

- **Yaw / pitch** are parallax, not rotation. The outline moves 0, while eyes, brows and mouth move 1 px. Optionally move the nose and mouth 1 px and the eyes 0, which fakes depth. Never move the outline more than 1 px [J]. Pre-drawn turned frames are the fallback if 1 px reads too weakly.
- **Roll** uses row-shear: shift rows above the eye line by `round(k·(row − pivotRow))`, where 1 px across 8 rows gives atan(1/8) ≈ 7°. Rotation by shearing is Paeth's three-shear decomposition. With integer offsets you get no resampling and no new colours [S 24, 25]. **Do not** rotate the canvas with a smooth transform; that is what causes mush. RotSprite (upscale ×8, rotate, downsample) is the quality option for pre-baking ±7° and ±14° frames offline [S 26, 27].
- **Breathing bob:** the whole head moves +1 px for one half of a cycle of about 3.2 s [S 6]. Pixel artists say 1 px is the maximum at 16×16, because "more than that" looks like bouncing [S 28]. Hold each pose at least 300–500 ms [S 28]. Pause the bob while speaking, because head beats replace it [J].
- **Expression swaps:** these work like dialogue portraits. Stardew portraits swap whole faces per line through emotion codes ($h, $s, $a, $u) [S 29]. Undertale portraits flap mouths and blink while text draws [S 30]. Here, swap only the **mouth, eye and brow sprites**. Keep the head layer continuous so swaps never pop the silhouette [J].
- **Smile in pixels:** corners go up 1 px (AU12), the cheek pixel lightens or appears under each eye, and the bottom row of each eye goes from 2 px to 1 px (AU6) [S 15 / J].
- **Frame rate:** compute at 60 fps but **quantise output changes to a 30 fps or 24 fps tick**. One-frame pixel flicker at 60 fps reads as noise [J].
- **Colour:** use a fixed palette with no anti-aliasing. Integer offsets keep it that way automatically.

---

## 7. References worth looking at

- Memoji / Animoji in FaceTime: watch how little the head moves while the user listens.
- Live2D idle rigs. The SDK breath and blink defaults are in [6] and [4].
- Duolingo "World Characters" on Rive: separate mouth and body state machines, plus idle nods, blinks and brows [17][31].
- Rhubarb Lip Sync mouth chart [16]. Toon Boom and Adobe Character Animator mouth sets [32].
- Undertale and Celeste dialogue portraits [30][33]. Stardew portrait sheets [29].

## Sources
1. https://developer.apple.com/documentation/arkit/arfaceanchor
2. https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation
3. https://arxiv.org/html/2601.08234v1 (52 ARKit blendshapes as a de-facto standard)
4. https://docs.live2d.com/en/cubism-sdk-manual/autoeyeblink
5. https://pubmed.ncbi.nlm.nih.gov/9399231/ (Bentivoglio 1997: 17 rest / 26 conversation / 4.5 reading)
6. https://docs.live2d.com/en/cubism-sdk-manual/breath
7. https://pmc.ncbi.nlm.nih.gov/articles/PMC4550266
8. https://pmc.ncbi.nlm.nih.gov/articles/PMC8188832 , https://pmc.ncbi.nlm.nih.gov/articles/PMC5844880 (gaze 20–65% / 30–80%; mutual face-gaze ≈ 2.2 s)
9. https://cris.tau.ac.il/en/publications/kinematics-of-head-movements-accompanying-speech-during-conversat-2/ (Hadar 1983: 89.9% speaking vs 12.8% listening frames moving)
10. https://www.cs.utep.edu/nigel/feedback/pdf/P25wlodarczak.pdf (fast nods > 1.5 Hz, slow < 1.5 Hz)
11. https://pure.mpg.de/pubman/item/item_2352806_6/component/file_2399997/ (Kendrick & Holler 2017, gaze aversion / cognitive load)
12. https://repository.upenn.edu/hms/51 (Lee, Badler & Badler, "Eyes Alive", SIGGRAPH 2002: separate talking/listening saccade models)
13. https://www.frontiersin.org/articles/10.3389/fpsyg.2019.02459 (head amplitude correlates with loudness)
14. https://pmc.ncbi.nlm.nih.gov/articles/PMC6291193/ (Hömke et al. 2018: 208 ms vs 607 ms listener blinks)
15. https://imotions.com/blog/learning/research-fundamentals/duchenne-smile/ , https://pmc.ncbi.nlm.nih.gov/articles/PMC6212581/figure/F2 (AU definitions)
16. https://github.com/DanielSWolf/rhubarb-lip-sync
17. https://blog.duolingo.com/world-character-visemes
18. https://docs.live2d.com/en/cubism-sdk-tutorials/native-lipsync-from-wav-web
19. https://github.com/DenchiSoft/VTubeStudio/wiki/VTS-Model-Settings
20. https://bionumbers.hms.harvard.edu/bionumber.aspx?id=100706 , https://en.wikipedia.org/wiki/Blink
21. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8500445/ (speaking movements raise blink rate)
22. https://mrl.cs.nyu.edu/projects/improv/ (Perlin & Goldberg, Improv)
23. https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
24. https://ocf.berkeley.edu/~fricke/projects/israel/paeth/rotation_by_shearing.html
25. https://graphicsinterface.org/wp-content/uploads/gi1986-15.pdf (Paeth 1986)
26. https://en.wikipedia.org/wiki/Pixel-art_scaling_algorithms#RotSprite
27. https://info.sonicretro.org/RotSprite
28. https://www.sprite-ai.art/guides/how-to-animate-pixel-art , https://www.slynyrd.com/blog/2018/8/19/pixelblog-8-intro-to-animation
29. https://stardewvalleywiki.com/Modding:Dialogue
30. https://giantbomb.com/wiki/Concepts/Animated_Portraits
31. https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life
32. https://www.adobe.com/learn/adobe-character-animator/web/lip-sync-mouth-shapes
33. https://www.thegamer.com/celeste-sound-designer-reveals-how-the-games-dialogue-audio-was-created/
