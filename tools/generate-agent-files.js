#!/usr/bin/env node
/* Generate the agent-facing surface from the app's own source of truth:
 *
 *   src/api/catalog.json  — machine-readable catalog (the JSON twin of
 *                           data.js + theory.js: instruments, tunings,
 *                           scales, chords, themes, the URL grammar).
 *   src/llms.txt          — a human/LLM-readable map of the site: what it
 *                           is, how to build a deep link, and the full
 *                           catalog, following the llmstxt.org convention.
 *
 * Both are derived from theory.js / data.js, so adding a scale or tuning in
 * one place regenerates everything here. Run:  node tools/generate-agent-files.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const { SCALES, CHORDS, INTERVAL_NAMES, FLAT_KEYS, SHARP_KEYS } =
    require('../src/theory.js');
const { INSTRUMENTS, THEMES } = require('../src/data.js');

const SITE = 'https://holyfret.com';
const SRC = path.join(__dirname, '..', 'src');

/* Open-string note names from MIDI numbers (pitch class only matters here).
 * Sharp spelling keeps it unambiguous; the app itself can respell per key. */
const CHROMATIC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const midiToNote = (m) => CHROMATIC[((m % 12) + 12) % 12];

const today = new Date().toISOString().slice(0, 10);

/* ---- shared, structured catalog ---- */

const instruments = Object.entries(INSTRUMENTS).map(([name, inst]) => {
    const tunings = Object.entries(inst.tunings).map(([tName, midi]) => ({
        name: tName,
        stringCount: midi.length,
        midi,
        notes: midi.map(midiToNote),
    }));
    return {
        name,
        frets: inst.frets,
        ...(inst.clef ? { clef: inst.clef } : {}),
        tunings,
    };
});

const scales = [...SCALES].map(([name, intervals]) => ({ name, intervals }));
const chords = [...CHORDS].map(([name, intervals]) => ({ name, intervals }));

/* ---- catalog.json ---- */

const catalog = {
    name: 'holyfret',
    url: SITE + '/',
    description:
        'See any scale, chord or interval across the fretboard of many string ' +
        'instruments (guitar, bass, ukulele, mandolin, banjo and more). Free, ' +
        'no sign-up. Every view has a shareable URL.',
    version: 1,
    generated: today,
    urlScheme: {
        base: SITE + '/index.html',
        note:
            'Append query parameters to the base to open an exact fretboard. ' +
            'URL-encode spaces (e.g. "Minor pentatonic" -> "Minor%20pentatonic"). ' +
            'Use either "scale" or "chord", not both.',
        params: {
            instrument: 'Instrument name from instruments[].name (default: Guitar).',
            tuning: 'A tuning name from that instrument\'s tunings[].name (default: its first tuning).',
            key: 'Root note. Flats: ' + FLAT_KEYS.join(' ') + '. Add sharps=1 to spell with sharps: ' + SHARP_KEYS.join(' ') + '.',
            scale: 'A scale name from scales[].name.',
            chord: 'A chord name from chords[].name.',
            mode: 'Label style: intervals | notes | both (default: intervals).',
            frets: 'Number of frets, 3-36 (default: the instrument\'s own count).',
            lefty: '1 for a left-handed board.',
            sheet: '1 to also show standard notation.',
        },
        examples: [
            {
                description: 'C major scale on guitar',
                url: SITE + '/index.html?instrument=Guitar&tuning=Standard&key=C&scale=Major',
            },
            {
                description: 'A minor pentatonic on bass',
                url: SITE + '/index.html?instrument=Bass&tuning=Standard&key=A&scale=Minor%20pentatonic',
            },
            {
                description: 'D7 chord on ukulele',
                url: SITE + '/index.html?instrument=Ukulele&tuning=Standard&key=D&chord=7',
            },
        ],
    },
    intervalNames: INTERVAL_NAMES,
    keys: { flat: FLAT_KEYS, sharp: SHARP_KEYS },
    instruments,
    scales,
    chords,
    themes: Object.keys(THEMES),
};

fs.mkdirSync(path.join(SRC, 'api'), { recursive: true });
fs.writeFileSync(
    path.join(SRC, 'api', 'catalog.json'),
    JSON.stringify(catalog, null, 2) + '\n',
);

/* ---- llms.txt ---- */

const L = [];
L.push('# holyfret');
L.push('');
L.push('> holyfret shows any scale, chord or interval across the fretboard of many');
L.push('> string instruments (guitar, bass, ukulele, mandolin, banjo and more). It is');
L.push('> a free, no-sign-up, in-browser tool at ' + SITE + '. Every view has a');
L.push('> shareable URL, so you can build a link to an exact fretboard and hand it to');
L.push('> a user. This file lists the full catalog and the URL grammar.');
L.push('');
L.push('## Building a link to a fretboard');
L.push('');
L.push('Open the interactive app at `' + SITE + '/index.html` with query parameters:');
L.push('');
L.push('```');
L.push(SITE + '/index.html?instrument=Guitar&tuning=Standard&key=E&scale=Minor%20pentatonic');
L.push('```');
L.push('');
L.push('Parameters (URL-encode spaces, e.g. `Minor%20pentatonic`):');
L.push('');
L.push('- `instrument` — an instrument name from the list below (default: Guitar).');
L.push('- `tuning` — a tuning name for that instrument (default: its first tuning).');
L.push('- `key` — root note: ' + FLAT_KEYS.join(' ') + ' (add `&sharps=1` to spell with sharps).');
L.push('- `scale` — a scale name from the list below, OR');
L.push('- `chord` — a chord name from the list below (use `scale` or `chord`, not both).');
L.push('- `mode` — `intervals`, `notes` or `both` (label style; optional).');
L.push('- `frets` — number of frets, 3-36 (optional). `lefty=1` for a left-handed board.');
L.push('');
L.push('Examples:');
L.push('');
for (const ex of catalog.urlScheme.examples) {
    L.push('- ' + ex.description + ': ' + ex.url);
}
L.push('');
L.push('## Machine-readable catalog');
L.push('');
L.push('- [catalog.json](' + SITE + '/api/catalog.json): every instrument, tuning');
L.push('  (as MIDI + note names), scale and chord, plus the URL grammar above, as JSON.');
L.push('');
L.push('## Guide pages (static, readable without JavaScript)');
L.push('');
L.push('- [Scale & chord guides](' + SITE + '/guides.html): reference pages with note');
L.push('  names, intervals and fretboard diagrams for common scales and chords.');
L.push('- [About holyfret](' + SITE + '/about.html)');
L.push('');
L.push('## Instruments');
L.push('');
for (const inst of instruments) {
    const tun = inst.tunings
        .map((t) => t.name + ' (' + t.notes.join(' ') + ')')
        .join(', ');
    const counts = inst.tunings.map((t) => t.stringCount);
    const lo = Math.min(...counts), hi = Math.max(...counts);
    const strDesc = (lo === hi ? lo : lo + '-' + hi) + ' strings';
    L.push('- **' + inst.name + '** — ' + strDesc + ', ' +
        inst.frets + ' frets. Tunings: ' + tun + '.');
}
L.push('');
L.push('## Scales');
L.push('');
L.push('Each scale is listed with its intervals (1 = root).');
L.push('');
for (const s of scales) {
    L.push('- **' + s.name + '** — ' + s.intervals.join(' '));
}
L.push('');
L.push('## Chords');
L.push('');
L.push('Each chord is listed with its intervals (1 = root).');
L.push('');
for (const c of chords) {
    L.push('- **' + c.name + '** — ' + c.intervals.join(' '));
}
L.push('');

fs.writeFileSync(path.join(SRC, 'llms.txt'), L.join('\n'));

/* ---- summary ---- */

console.log('Generated:');
console.log('  src/api/catalog.json  (' +
    instruments.length + ' instruments, ' +
    scales.length + ' scales, ' + chords.length + ' chords)');
console.log('  src/llms.txt');
