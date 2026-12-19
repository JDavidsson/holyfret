#!/usr/bin/env node
/* Apply the dark theme to the public content pages in place.
 *
 * The site is dark. The app (index.html) and its experimental.css /
 * experimental.js are hand-authored, but the content pages — About, Guides and
 * the scale/chord guide pages — are generated (the guide pages by landing.py),
 * and come out in the plain light markup. This script skins them dark:
 *
 *   - layers experimental.css on top of style.css;
 *   - declares a dark colour-scheme;
 *   - swaps in the site header (brand + slogan + Home/Guides/About nav),
 *     lifted out of the reading column so the top bar matches the app;
 *   - recolours the baked fretboard SVGs for the dark board.
 *
 * It is idempotent: run it on fresh landing.py output (or re-run it), and
 * already-skinned pages are left unchanged. It edits pages in place and does
 * NOT touch the paths, so the public URLs are unaffected.
 *
 * Run: node tools/skin-dark.js   (from the repo root)
 */

'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');

/* content pages, relative to src/ */
function listPages() {
    const pages = ['about.html', 'guides.html'];
    for (const dir of ['scales', 'chords']) {
        const d = path.join(SRC, dir);
        if (!fs.existsSync(d)) continue;
        for (const f of fs.readdirSync(d).sort()) {
            if (f.endsWith('.html')) pages.push(dir + '/' + f);
        }
    }
    return pages;
}

/* recolour the inline SEO fretboard SVGs for the dark board */
function recolorSvg(html) {
    return html
        .replace(/fill="#1a1a1a"\/><text([^>]*?)fill="white"/g,
            'fill="#d98b3f"/><text$1fill="#241a10"')
        .replace(/fill="#1a1a1a"/g, 'fill="#d98b3f"')
        .replace(/fill="#464646"/g, 'fill="#4a5568"')
        .replace(/(<rect\b[^>]*?)fill="white"/g, '$1fill="#201a14"')
        .replace(/stroke="#c8c8c8"/g, 'stroke="#6f6456"')
        .replace(/stroke="#d5d5d5"/g, 'stroke="#3f352b"')
        .replace(/stroke="#6d6d6d"/g, 'stroke="#9a8a76"')
        .replace(/fill="#9a9a9a"/g, 'fill="#b2a899"');
}

function skin(html, rel) {
    const depth = rel.includes('/') ? 1 : 0;   // folders below src/
    const up = '../'.repeat(depth);            // '' for root pages, '../' for scales/chords

    // 1. layer experimental.css on top of style.css (once)
    if (!html.includes(up + 'experimental.css"')) {
        html = html.replace(
            `<link rel="stylesheet" href="${up}style.css">`,
            `<link rel="stylesheet" href="${up}style.css">\n` +
            `<link rel="stylesheet" href="${up}experimental.css">`);
    }

    // 2. declare a dark colour-scheme (once)
    if (!/name="color-scheme"/.test(html)) {
        html = html.replace(/(<meta name="viewport"[^>]*>)/,
            '$1\n<meta name="color-scheme" content="dark">');
    }

    // 3. swap in the canonical site header, lifted out of the reading column.
    //    Only matches the plain (un-skinned) markup, so re-runs are no-ops.
    const header =
`<header>
  <div class="header-bar">
    <span class="brand"><a class="logo" href="${up}index.html">holyfret.com</a> <span class="brand-sep">&mdash;</span> <span class="brand-slogan">Get a grip on the fretboard</span></span>
    <nav class="sitenav"><a href="${up}index.html">Home</a> &middot; <a href="${up}guides.html">Guides</a> &middot; <a href="${up}about.html">About</a></nav>
  </div>
</header>`;
    html = html.replace(/<main class="lp">\s*<div class="header-bar">[\s\S]*?<\/div>/,
        header + '\n<main class="lp">');

    // 4. recolour the baked diagrams (no-op once already dark)
    html = recolorSvg(html);

    return html;
}

function main() {
    let changed = 0;
    for (const rel of listPages()) {
        const file = path.join(SRC, rel);
        const before = fs.readFileSync(file, 'utf8');
        const after = skin(before, rel);
        if (after !== before) { fs.writeFileSync(file, after); changed++; }
    }
    console.log(`skin-dark: updated ${changed} content page(s)`);
}

main();
