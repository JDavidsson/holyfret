/* Experimental-only enhancements, kept entirely separate from main.js so the
 * app's state and music logic are untouched:
 *
 *   1. force the Rosewood board theme (this build ships that one look);
 *   2. colour each selected note by its harmonic function relative to the
 *      key (root / 3rd / 5th / 7th / passing tone), re-applied whenever the
 *      board re-renders;
 *   3. a small legend under the board;
 *   4. remember whether "More options" is expanded.
 *
 * The colours are inline styles on the markers, so they win over the theme's
 * own marker colours on screen. The PNG export renders separately from the
 * theme object and is unaffected. Everything is wrapped so a failure here can
 * never break the underlying app.
 */

(function () {
    'use strict';

    /* chromatic steps from the root (0..11) -> a function colour. Chord
     * tones (root, 3rd, 5th, 7th) are coloured; the scale's passing tones
     * stay a quiet neutral so the harmony reads at a glance. Mirrors the
     * --iv-* custom properties in experimental.css. */
    var ROOT = '#c47f22', THIRD = '#2f8a63', FIFTH = '#3f74b4',
        SEVENTH = '#8a5bac', OTHER = '#767b8c';
    var IV_COLOR = {
        0: ROOT,                        // 1
        3: THIRD, 4: THIRD,             // b3 / 3
        7: FIFTH,                       // 5
        10: SEVENTH, 11: SEVENTH,       // b7 / 7
        1: OTHER, 2: OTHER, 5: OTHER, 6: OTHER, 8: OTHER, 9: OTHER
    };

    function rootPc() {
        try {
            var el = document.getElementById('key-select');
            /* keyIndex() is a global from theory.js */
            return el ? keyIndex(el.value) : -1;
        } catch (e) { return -1; }
    }

    function recolor() {
        try {
            var root = rootPc();
            if (root < 0) return;
            var markers = document.querySelectorAll('#fretboard-container .marker.highlight');
            markers.forEach(function (m) {
                if (m.classList.contains('hidden-marker')) return;
                var pc = Number(m.dataset.pc);
                if (Number.isNaN(pc)) return;
                var iv = ((pc - root) % 12 + 12) % 12;
                m.style.backgroundColor = IV_COLOR[iv] || OTHER;
            });
        } catch (e) { /* never break the app */ }
    }

    function buildLegend() {
        try {
            var cont = document.getElementById('fretboard-container');
            if (!cont || document.getElementById('iv-legend')) return;
            var items = [
                ['Root', ROOT], ['3rd', THIRD], ['5th', FIFTH],
                ['7th', SEVENTH], ['Other', OTHER]
            ];
            var row = document.createElement('div');
            row.id = 'iv-legend';
            row.className = 'iv-legend';
            items.forEach(function (it) {
                var k = document.createElement('span');
                k.className = 'k';
                var sw = document.createElement('span');
                sw.className = 'sw';
                sw.style.backgroundColor = it[1];
                k.appendChild(sw);
                k.appendChild(document.createTextNode(it[0]));
                row.appendChild(k);
            });
            cont.insertAdjacentElement('afterend', row);
        } catch (e) { /* ignore */ }
    }

    function forceRosewood() {
        try {
            var sel = document.getElementById('theme-select');
            if (sel && sel.value !== 'Rosewood') {
                sel.value = 'Rosewood';
                sel.dispatchEvent(new Event('change'));
            }
        } catch (e) { /* ignore */ }
    }

    function init() {
        forceRosewood();
        buildLegend();
        recolor();

        /* re-colour on every board re-render. We watch childList only, so our
         * own inline style writes (attribute changes) don't retrigger it. */
        try {
            var cont = document.getElementById('fretboard-container');
            if (cont) {
                new MutationObserver(function () { recolor(); })
                    .observe(cont, { childList: true, subtree: true });
            }
        } catch (e) { /* ignore */ }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    /* belt and braces: main.js may finish its first render on window load */
    window.addEventListener('load', function () { forceRosewood(); recolor(); });

    /* ---- remember the "More options" open state ---- */
    try {
        var adv = document.getElementById('advanced');
        if (adv) {
            if (localStorage.getItem('holyfret-advanced') === 'open') { adv.open = true; }
            adv.addEventListener('toggle', function () {
                try { localStorage.setItem('holyfret-advanced', adv.open ? 'open' : 'closed'); } catch (e) { }
            });
        }
    } catch (e) { /* ignore */ }
})();
