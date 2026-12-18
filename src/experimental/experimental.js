/* Chrome-only helpers for the experimental UI: the dark/light toggle and
 * remembering whether "More options" is expanded. Kept entirely separate
 * from main.js — it only touches presentation, never the app's state. */

(function () {
    'use strict';
    var root = document.documentElement;

    /* ---- dark / light toggle ---- */
    var btn = document.getElementById('chrome-toggle');

    function effectiveMode() {
        if (root.dataset.chrome === 'dark' || root.dataset.chrome === 'light') {
            return root.dataset.chrome;
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function setMode(mode) {
        root.dataset.chrome = mode;
        try { localStorage.setItem('holyfret-chrome', mode); } catch (e) { /* private mode */ }
        reflect();
    }

    function reflect() {
        if (btn) { btn.setAttribute('aria-pressed', String(effectiveMode() === 'dark')); }
    }

    if (btn) {
        btn.addEventListener('click', function () {
            setMode(effectiveMode() === 'dark' ? 'light' : 'dark');
        });
    }
    reflect();

    /* ---- remember the "More options" open state ---- */
    var adv = document.getElementById('advanced');
    if (adv) {
        try {
            if (localStorage.getItem('holyfret-advanced') === 'open') { adv.open = true; }
        } catch (e) { /* ignore */ }
        adv.addEventListener('toggle', function () {
            try {
                localStorage.setItem('holyfret-advanced', adv.open ? 'open' : 'closed');
            } catch (e) { /* ignore */ }
        });
    }
})();
