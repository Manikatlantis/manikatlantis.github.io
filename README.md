# Manik Sharma, portfolio

My website: https://manikatlantis.github.io. A small 3D world in which every island is a project I worked on. A 3D figure of me rides along on a paper bird and explains each project out loud. Plain JavaScript modules and three.js, no build step, no trackers, no cookies.

**Run it:** `python3 -m http.server` in this folder, then open http://localhost:8000. Opening `index.html` straight from disk will not work, because browsers block modules there.

**Change it**

- Words, facts and links: `js/content.js`. Afterwards run `node tools/make-pages.mjs`, which writes the plain pages (`resume.html`, `404.html`) from the same words.
- One file per island: `js/worlds/`. Flight, visits and the guided tour: `js/main.js`. Buttons, panels, letter and résumé: `js/ui.js`.
- The view from above: `js/setting.js`. The sea: `js/deep.js`. Lanterns, the great fish and the ending: `js/wonders.js`. Music and sound effects, made in code while the page runs: `js/audio.js`.
- Hear Me Out plays four real pieces from `music/`: the same eight notes as grief, anger, calm and hope. `data/moods.json` lists every note and when it sounds, and the picture in `js/worlds/pearl.js` follows that list.
- UMass Boston is the largest place: `js/worlds/beacon.js` puts it together from the parts in `js/harbor/` (light, water, the campus, the lighthouse, shuttle and walking routes, drones, fishing, signs). The footprints are in `data/campus.json`, the drone pictures in `data/drones.bin`, and the twelve recordings I made for the real campus website in `voice/campus/`.
- The figure: `js/head.js` draws the head. My cartoon character was redrawn from 24 angles, each with its own mouths and eyes (`data/head.*`, `lips.webp`, `eyes.webp`), and the angles nearest to the visitor are blended. `data/core.webp` is the same head as one closed shape, for the views from behind. `js/me.js` adds neck, collar and body (`data/me.*`), with cloth that gives way to chin, hips and thighs. `js/moves.js` holds the 35 poses and the springs between them, `js/acting.js` decides which one comes next at each place and which face goes with it, `js/props.js` has the things it holds, `js/sparks.js` the drifting seeds of light, `js/lips.js` moves the lips with the recordings, and `js/guide.js` places the figure, lets it ride and leap off the bird, and decides when it speaks.
- What it says: one recording per project in `voice/`. To change a line, record it again and run `python3 tools/make-voice.py FOLDER`, which also sets the captions and the lip movements (needs `pip install pocketsphinx`).
- `js/plain.js` runs without the 3D part and offers the résumé if that part cannot load.
- `?hour=6` (0 to 23) shows the sky at another time of day.

**Keys:** arrows or A and D steer, W boosts, 1 to 9 and 0 pick a project, N next, V view from above, M sound, R résumé, Escape close.

**Safety:** the page only runs its own files (see the Content-Security-Policy line at the top of `index.html`), asks for no permissions and sends nothing anywhere.

© 2026 Manik Sharma. Credits: the voice is a ready-made one from ElevenLabs. The instruments in Hear Me Out are recordings from VSCO 2 Community Edition and VCSL by Versilian Studios, and a cello by Karoryfer Lecolds and bigcat instruments (all CC0). three.js (MIT, imports changed to relative paths). Rozha One and Anek Latin (SIL Open Font License). Campus footprints © OpenStreetMap contributors (ODbL).
