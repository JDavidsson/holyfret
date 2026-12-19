#!/usr/bin/env node
/* Build the dark-skinned mirror of the public content pages under
 * src/experimental/.
 *
 * The experimental app itself (experimental/index.html, experimental.css,
 * experimental.js) is hand-authored and is NEVER touched here. This script
 * only mirrors the *content* pages — About, Guides and the scale/chord guide
 * pages — into experimental/ so the whole experimental site shares one dark
 * theme.
 *
 * How it works: each page is copied verbatim except for a few mechanical
 * rewrites —
 *   - the stylesheet gains experimental.css on top of style.css;
 *   - root-relative assets (style.css, favicon.svg, vendor/) get one extra
 *     "../" because the copy lives one folder deeper;
 *   - every other link is left as-is: because the folder layout is mirrored,
 *     a relative link like ../guides.html already resolves to the
 *     experimental copy, and the home/CTA links land on the experimental app;
 *   - the "Simple" nav link is dropped;
 *   - the pages are marked noindex (they are a staging mirror of indexed
 *     pages, so must not compete with them in search);
 *   - the baked SEO fretboard SVGs are recoloured for the dark board.
 *
 * Run: node tools/build-experimental.js   (from the repo root)
 */

'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const OUT = path.join(SRC, 'experimental');

/* source pages, relative to src/ */
function listPages() {
    const pages = ['about.html', 'guides.html'];
    for (const dir of ['scales', 'chords']) {
        for (const f of fs.readdirSync(path.join(SRC, dir)).sort()) {
            if (f.endsWith('.html')) pages.push(dir + '/' + f);
        }
    }
    return pages;
}

/* recolour the inline SEO fretboard SVGs for the dark board */
function recolorSvg(html) {
    return html
        // root note: amber disc with dark text (circle + its text share a line)
        .replace(/fill="#1a1a1a"\/><text([^>]*?)fill="white"/g,
            'fill="#d98b3f"/><text$1fill="#241a10"')
        // any stray root disc without inline text
        .replace(/fill="#1a1a1a"/g, 'fill="#d98b3f"')
        // ordinary notes: cool slate (white label stays readable)
        .replace(/fill="#464646"/g, 'fill="#4a5568"')
        // board background: dark wood
        .replace(/(<rect\b[^>]*?)fill="white"/g, '$1fill="#201a14"')
        // strings / frets / nut / fret-numbers
        .replace(/stroke="#c8c8c8"/g, 'stroke="#6f6456"')
        .replace(/stroke="#d5d5d5"/g, 'stroke="#3f352b"')
        .replace(/stroke="#6d6d6d"/g, 'stroke="#9a8a76"')
        .replace(/fill="#9a9a9a"/g, 'fill="#b2a899"');
}

function transform(html, rel) {
    const depth = rel.includes('/') ? 2 : 1;      // folders below experimental/
    const up = '../'.repeat(depth);               // root-ward prefix for the copy
    const toExp = '../'.repeat(depth - 1) || './'; // experimental/ from the copy
    const origUp = '../'.repeat(depth - 1);        // root-ward prefix in the source

    // 1. stylesheet: bump style.css and layer experimental.css on top
    html = html.replace(
        `<link rel="stylesheet" href="${origUp}style.css">`,
        `<link rel="stylesheet" href="${up}style.css">\n` +
        `<link rel="stylesheet" href="${toExp === './' ? '' : toExp}experimental.css">`);

    // 2. other root assets gain the extra "../"
    html = html.replace(`href="${origUp}favicon.svg"`, `href="${up}favicon.svg"`);
    html = html.replace(new RegExp(`src="${origUp}vendor/`, 'g'), `src="${up}vendor/`);

    // 3. noindex + dark colour-scheme, right after the viewport meta
    html = html.replace(/(<meta name="viewport"[^>]*>)/,
        '$1\n<meta name="robots" content="noindex, nofollow">\n' +
        '<meta name="color-scheme" content="dark">');

    // 4. replace the whole top bar with the app's canonical header — the brand
    //    with its slogan and the Home/Guides/About nav — lifted out of the
    //    reading column so the menu bar is identical to the app's on every page.
    const header =
`<header>
  <div class="header-bar">
    <span class="brand"><a class="logo" href="${origUp}index.html">holyfret.com</a> <span class="brand-sep">&mdash;</span> <span class="brand-slogan">Get a grip on the fretboard</span></span>
    <nav class="sitenav"><a href="${origUp}index.html">Home</a> &middot; <a href="${origUp}guides.html">Guides</a> &middot; <a href="${origUp}about.html">About</a></nav>
  </div>
</header>`;
    html = html.replace(/<main class="lp">\s*<div class="header-bar">[\s\S]*?<\/div>/,
        header + '\n<main class="lp">');

    // 5. recolour the baked diagrams
    html = recolorSvg(html);

    return html;
}

function main() {
    const pages = listPages();
    let n = 0;
    for (const rel of pages) {
        const src = fs.readFileSync(path.join(SRC, rel), 'utf8');
        const out = path.join(OUT, rel);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, transform(src, rel));
        n++;
    }
    console.log(`Wrote ${n} experimental content pages under ${path.relative(process.cwd(), OUT)}/`);
}

main();
