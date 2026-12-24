#!/usr/bin/env python3
"""Turn recordings into the spoken lines of the website.

    python3 tools/make-voice.py FOLDER     new recordings
    python3 tools/make-voice.py            only the lips, for the recordings that are in voice/ already

FOLDER holds one recording per line, named after it: welcome.mp3, ruby.mp3, topaz.mp3 ... (wav and m4a work too).
For each one this evens out the loudness, writes voice/<name>.mp3, measures 25 times a second how loud and open the
voice is, and finds out when each sound of the text starts, so that the figure's lips say the real words.
Needs ffmpeg, numpy and pocketsphinx (pip install pocketsphinx).

A new recording has its own timing: set the start of each caption below (seconds into the recording). When the words
change, change them in SPOKEN too: small letters, numbers written out, and unusual words in SOUNDS.
"""
import json, os, re, subprocess, sys
import numpy as np
from pocketsphinx import Decoder

CAPTIONS = {
    'welcome': [(0, 'Hi, I’m Manik. Welcome to my website!'), (3.33, 'Every island here is a project I worked on.'), (5.89, 'Pick one from the list, or click an island,'), (8.17, 'and I’ll come along and tell you about it.')],
    'ruby': [(0, 'This is the center, and this is me.'), (3.1, 'Manik means ruby in Hindi, so I gave myself the biggest one.'), (7.22, 'I graduated from UMass Boston in August 2026,'), (10.54, 'in computer science and physics, summa cum laude.'), (13.58, 'The island below is my campus, built from its real footprints.'), (17.22, 'Right now I’m looking for my first full-time software role,'), (20.18, 'in Boston or anywhere in the US.')],
    'topaz': [(0, 'This is PuranPaper, the animation project I founded.'), (3.68, 'It retells Hindu scripture as short animated films,'), (6.76, 'and I direct every episode: the stories, the look, the edit, and the final yes.'), (12.32, 'In its first 30 days it reached 30 million views'), (15.24, 'and 30,000 followers.'), (17.76, 'This scene is the Samudra Manthan, the churning of the ocean.'), (21.52, 'Go on, pull the serpent.')],
    'emerald': [(0, 'Rizz the Grid forecasts how dirty the electricity will be,'), (3.41, 'state by state, fourteen days ahead.'), (6.13, 'I built it with my team at HackHarvard 2025,'), (9.13, 'on seven years of US energy data.'), (11.57, 'Our forecast was 50% more accurate than the baseline tool we were given.'), (15.89, 'Every tower here is a prediction.'), (18.13, 'The taller it is, the more fossil power we expect in that state.')],
    'diamond': [(0, 'This one is my physics research.'), (2.17, 'I trained a neural network on a model of tiny magnets,'), (4.99, 'and asked it one question.'), (6.77, 'At exactly what temperature does their order break?'), (9.69, 'It said between 2.25 and 2.27.'), (13.13, 'The true answer is 2.269.'), (15.97, 'Drag the slider from cold to hot, and watch it happen.')],
    'pearl': [(0, 'Hear Me Out takes your story and writes you a song.'), (3.16, 'Behind it is a five-stage Claude pipeline'), (5.36, 'that finds the feeling, picks the tempo and the key,'), (8.32, 'writes the words, and has ElevenLabs sing them.'), (11.12, 'My team built it for HackHealth 2026, and we took second place.'), (15.12, 'Pick a mood, and listen to the sea.')],
    'coral': [(0, 'TronBlazer is a racing game I built for my computer graphics course,'), (3.6, 'and then I just kept going.'), (5.44, 'It has my own neon shaders, nitro, AI riders, and a ghost of your best lap.'), (10.88, 'This is a small arena in its honor.'), (12.96, 'Press Ride, and try not to hit the walls!')],
    'hessonite': [(0, 'Skin models fail most often on dark skin,'), (2.91, 'because dark skin is missing from the data.'), (5.31, 'As an MIT Break Through Tech AI fellow,'), (8.03, 'I led our team to first place, out of more than 240 teams.'), (12.51, 'We moved to vision transformers, and ran over 200 sweeps to get there.'), (17.07, 'Slide the training bar, and watch the pieces come together.')],
    'sapphire': [(0, 'JobOps reads the job market for me every morning.'), (3.21, 'It checks more than a hundred sources, removes the duplicates,'), (6.45, 'ranks what is left, and fills in the form.'), (9.01, 'On a typical day, that is 23,000 postings.'), (12.69, 'But it never presses submit. A person does that.')],
    'cat': [(0, 'At MIT’s quantum hackathon, my team took third place in the D-Wave challenge.'), (4.92, 'We modeled how to move supplies, and ran it on a quantum annealer.'), (8.52, 'The answers were about 50% better than the classical solvers we compared them with.'), (13.08, 'Drop both, and you’ll see why that can work.')],
    'beacon': [(0, 'This is my university, UMass Boston,'), (3.38, 'the way I would build its website.'), (5.5, 'I made it on my own: a 3D flight over the real campus,'), (9.18, 'twelve buildings that tell you their story,'), (11.3, 'a live shuttle tracker, walking routes, a fishing game,'), (14.5, 'and a chatbot named Harbor.'), (16.3, 'It speaks eleven languages.'), (18.3, 'Here it is at night, in paper.'), (20.32, 'Tap a building, or take the tour.')],
    'end': [(0, 'And that is everything. Thank you for looking around.'), (3.16, 'If you think we could work together, write to me.'), (5.64, 'I read every letter.')],
}
SPOKEN = {
    'welcome': "hi i'm manik welcome to my website every island here is a project i worked on pick one from the list or click an island and i'll come along and tell you about it",
    'ruby': "this is the center and this is me manik means ruby in hindi so i gave myself the biggest one i graduated from you mass boston in august twenty twenty six in computer science and physics summa cumlaude the island below is my campus built from its real footprints right now i'm looking for my first full time software role in boston or anywhere in the u s",
    'topaz': 'this is puranpaper the animation project i founded it retells hindu scripture as short animated films and i direct every episode the stories the look the edit and the final yes in its first thirty days it reached thirty million views and thirty thousand followers this scene is the samudra manthan the churning of the ocean go on pull the serpent',
    'emerald': 'rizz the grid forecasts how dirty the electricity will be state by state fourteen days ahead i built it with my team at hackharvard twenty twenty five on seven years of u s energy data our forecast was fifty percent more accurate than the baseline tool we were given every tower here is a prediction the taller it is the more fossil power we expect in that state',
    'diamond': 'this one is my physics research i trained a neural network on a model of tiny magnets and asked it one question at exactly what temperature does their order break it said between two point two five and two point two seven the true answer is two point two six nine drag the slider from cold to hot and watch it happen',
    'pearl': 'hear me out takes your story and writes you a song behind it is a five stage claude pipeline that finds the feeling picks the tempo and the key writes the words and has elevenlabs sing them my team built it for hackhealth twenty twenty six and we took second place pick a mood and listen to the sea',
    'coral': 'tronblazer is a racing game i built for my computer graphics course and then i just kept going it has my own neon shaders nitro a i riders and a ghost of your best lap this is a small arena in its honor press ride and try not to hit the walls',
    'hessonite': 'skin models fail most often on dark skin because dark skin is missing from the data as an m i t break through tech a i fellow i led our team to first place out of more than two hundred and forty teams we moved to vision transformers and ran over two hundred sweeps to get there slide the training bar and watch the pieces come together',
    'sapphire': 'jobops reads the job market for me every morning it checks more than a hundred sources removes the duplicates ranks what is left and fills in the form on a typical day that is twenty three thousand postings but it never presses submit a person does that',
    'cat': "at m i t's quantum hackathon my team took third place in the d wave challenge we modeled how to move supplies and ran it on a quantum annealer the answers were about fifty percent better than the classical solvers we compared them with drop both and you'll see why that can work",
    'beacon': 'this is my university you mass boston the way i would build its website i made it on my own a three d flight over the real campus twelve buildings that tell you their story a live shuttle tracker walking routes a fishing game and a chatbot named harbor it speaks eleven languages here it is at night in paper tap a building or take the tour',
    'end': 'and that is everything thank you for looking around if you think we could work together write to me i read every letter',
}
SOUNDS = {  # words that are not in the dictionary, or said in their own way
    'manik': ['M AA N IH K', 'M AA N IY K'],
    'cumlaude': ['K UH M L AW D EY', 'K AH M L AW D IY', 'K AH M L AO D'],
    'puranpaper': ['P UH R AA N P EY P ER', 'P UW R AA N P EY P ER'],
    'samudra': ['S AH M UH D R AH', 'S AH M UW D R AH'],
    'manthan': ['M AH N TH AH N', 'M AA N T AH N'],
    'rizz': ['R IH Z'],
    'hackharvard': ['HH AE K HH AA R V ER D'],
    'elevenlabs': ['IH L EH V AH N L AE B Z'],
    'hackhealth': ['HH AE K HH EH L TH'],
    'tronblazer': ['T R AA N B L EY Z ER'],
    'jobops': ['JH AA B AA P S'],
    'hackathon': ['HH AE K AH TH AA N'],
    'annealer': ['AH N IY L ER'],
    'solvers': ['S AA L V ER Z'],
    "t's": ['T IY Z'],
    'summa': ['S UH M AH', 'S AH M AH'],
    'retells': ['R IY T EH L Z'],
    'shaders': ['SH EY D ER Z'],
    'nitro': ['N AY T R OW'],
    'hindu': ['HH IH N D UW'],
    'footprints': ['F UH T P R IH N T S'],
    'claude': ['K L AO D'],
    'chatbot': ['CH AE T B AA T'],
    'duplicates': ['D UW P L AH K AH T S'],
}
# each sound as a shape of the mouth (js/lips.js knows the shapes); some sounds are two shapes in a row
SHAPE = dict(AA='a', AE='c', AH='u', AO='o', EH='e', ER='r', IH='i', IY='y', UH='q', UW='w', B='m', M='m', P='m', F='f', V='f', W='w', Y='y', L='l', R='r', S='s', Z='s', SH='j', ZH='j', CH='j', JH='j', T='t', D='t', N='t', TH='i', DH='i', K='k', G='k', NG='k', HH='k', AW='aw', AY='ai', EY='ey', OW='ow', OY='oy')
RATE, FPS = 16000, 25
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def loudness(src):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', 'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(re.findall(r'\{[^{}]*\}', out)[-1])
    return f"highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"


def samples(mp3):
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True).stdout


def loud(raw):
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop, win = RATE // FPS, RATE // 20
    n = len(x) // hop + 1
    x = np.pad(x, (win // 2, win + hop))
    frames = np.stack([x[i * hop:i * hop + win] for i in range(n)]) * np.hanning(win)
    p = np.abs(np.fft.rfft(frames, axis=1)) ** 2 + 1e-9
    f = np.fft.rfftfreq(win, 1 / RATE)
    band = lambda a, b: p[:, (f >= a) & (f < b)].sum(1)
    db = 10 * np.log10(band(120, 3600))
    level = np.clip((db - (np.percentile(db, 95) - 27)) / 27, 0, 1)
    open_ = band(550, 1300) / (band(200, 550) + band(550, 1300))                      # "ah" against "ee" and "oo"
    jaw = level ** 1.25 * (.42 + .58 * np.clip(open_ * 1.35, 0, 1))
    jaw = np.convolve(np.pad(jaw, 1, mode='edge'), [.22, .56, .22], 'valid')
    jaw /= max(np.percentile(jaw, 97), .01)
    return ''.join(str(int(round(v * 9))) for v in np.clip(jaw, 0, 1))


def lips(raw, text):
    """Two characters for each sound: its shape, and how long it lasts (hundredths of a second, base 36)."""
    d = Decoder(samprate=RATE, loglevel='FATAL', beam=1e-80, wbeam=1e-60, pbeam=1e-80, bestpath=False)
    for word, ways in SOUNDS.items():
        for k, way in enumerate(ways):
            q = word if k == 0 else f'{word}({k + 1})'
            if d.lookup_word(q) is None:
                d.add_word(q, way, True)
    missing = {w for w in text.split() if d.lookup_word(w) is None}
    if missing:
        sys.exit(f'Add these words to SOUNDS: {missing}')
    for step in (lambda: d.set_align_text(text), lambda: d.set_alignment()):  # first the words, then the sounds in them
        step(); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
    out = []
    for word in d.get_alignment():
        for sound in word:
            shape = SHAPE.get(re.sub(r'\d', '', sound.name), '.')
            first = round(sound.duration * .55) if len(shape) > 1 else sound.duration
            for c, n in zip(shape, (first, sound.duration - first)):
                if n > 0 and out and out[-1][0] == c:
                    out[-1][1] += n
                elif n > 0:
                    out.append([c, n])
    b36, track = '0123456789abcdefghijklmnopqrstuvwxyz', ''
    for c, n in out:
        while n > 0:
            track += c + b36[min(n, 35)]
            n -= 35
    return track


def main(folder=None):
    lines = {}
    for name, caps in CAPTIONS.items():
        out = f'{HERE}/voice/{name}.mp3'
        src = next((f'{folder}/{name}{e}' for e in ('.wav', '.mp3', '.m4a', '.src.mp3') if os.path.exists(f'{folder}/{name}{e}')), None)
        if folder and not src:
            sys.exit(f'No recording called {name} in {folder}.')
        if folder:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-map_metadata', '-1', '-af', loudness(src), '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-id3v2_version', '0', out], check=True)
        secs = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout)
        raw = samples(out)
        lines[name] = {'t': round(secs, 2), 'c': [list(c) for c in caps], 'j': loud(raw), 'v': lips(raw, SPOKEN[name])}
        print(f'{name:10} {secs:5.1f} s  {os.path.getsize(out) // 1024:4} KB')
    lines['hello'] = {**lines['welcome'], 'f': 'welcome', 't': 3.35, 'c': lines['welcome']['c'][:1], 'j': lines['welcome']['j'][:84]}
    json.dump(lines, open(f'{HERE}/voice/lines.json', 'w'), ensure_ascii=False, separators=(',', ':'))


main(*sys.argv[1:]) if len(sys.argv) < 3 and '-h' not in sys.argv[1:] else sys.exit(__doc__)
