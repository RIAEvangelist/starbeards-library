// Dedicated Studio Art Bible & Reference Sheets page controller (art-bible.html).
import {
    SECTION_META,
    createEntryImage,
    el,
    getEntrySection,
    hasCustomModelSheets,
    hasProductionSpec,
    loadCatalog,
    profileHref
} from './catalog.js';
import { initColorSchemeToggle } from './theme.js';

initColorSchemeToggle();

const grid = document.querySelector('#art-bible-grid');
const count = document.querySelector('#art-bible-count');
const searchInput = document.querySelector('#art-bible-search');
const sectionSelect = document.querySelector('#art-bible-section');
const tierSelect = document.querySelector('#art-bible-tier');
const filterForm = document.querySelector('#art-bible-filters');

let allSpecs = [];

function render() {
    if (!grid) return;
    const query = (searchInput?.value || '').toLocaleLowerCase().trim();
    const sectionVal = sectionSelect?.value || '';
    const tierVal = tierSelect?.value || '';

    const fragment = document.createDocumentFragment();
    let visible = 0;

    // Sort studio model-sheet packs first so illustrated turnarounds shine at the top
    const ordered = [...allSpecs].sort(function sortSpecs(a, b) {
        const aCustom = hasCustomModelSheets(a) ? 0 : 1;
        const bCustom = hasCustomModelSheets(b) ? 0 : 1;
        return aCustom - bCustom;
    });

    for (const entry of ordered) {
        const section = getEntrySection(entry);
        if (sectionVal && section !== sectionVal) continue;
        if (tierVal === 'studio' && !hasCustomModelSheets(entry)) continue;
        if (tierVal === 'plates' && hasCustomModelSheets(entry)) continue;

        const searchable = [entry.name, entry.role, entry.summary, SECTION_META[section].label].join(' ').toLocaleLowerCase();
        if (query && !searchable.includes(query)) continue;

        const card = document.createElement('a');
        card.className = 'lore-sheet-card';
        card.href = profileHref(entry.id) + '#production-studio';

        card.append(createEntryImage(entry, 'lore-sheet-thumb'));

        const body = document.createElement('div');
        body.className = 'lore-sheet-body';
        body.append(el('p', SECTION_META[section].singular + ' · ' + entry.role, 'character-eyebrow'));
        body.append(el('h2', entry.name));

        const sheets = entry.production.sheets || [];
        const stages = [...new Set(sheets.map(function stageOf(s) { return s.stage; }))];
        const metaText = sheets.length
            ? sheets.length + (hasCustomModelSheets(entry) ? ' studio ' : ' reference ') + (sheets.length === 1 ? 'plate' : 'plates') + (stages.length ? ' · ' + stages.join(' · ') : '')
            : 'Canonical color palette & continuity spec';
        body.append(el('p', metaText, 'lore-sheet-meta'));

        if (entry.production.palette && entry.production.palette.length) {
            const dots = document.createElement('div');
            dots.className = 'lore-swatch-strip';
            dots.setAttribute('aria-label', entry.name + ' canonical color palette');
            for (const sw of entry.production.palette.slice(0, 6)) {
                const chip = document.createElement('span');
                chip.className = 'lore-swatch-dot';
                chip.style.backgroundColor = sw.hex;
                chip.title = sw.name + ' (' + sw.hex + ')';
                dots.append(chip);
            }
            body.append(dots);
        }

        body.append(el('span', 'Open deep dive & art sheet →', 'character-card-cta'));
        card.append(body);
        fragment.append(card);
        visible += 1;
    }

    grid.replaceChildren(fragment);
    if (count) {
        const studioTotal = allSpecs.filter(hasCustomModelSheets).length;
        count.textContent = visible === allSpecs.length
            ? allSpecs.length + ' complete art specs across every character, ship, plant, place & planet (' + studioTotal + ' with multi-stage studio model sheets, ' + (allSpecs.length - studioTotal) + ' with palettes & book reference plates)'
            : 'Showing ' + visible + ' of ' + allSpecs.length + ' art bible entries';
    }
}

async function boot() {
    try {
        const all = await loadCatalog();
        allSpecs = all.filter(hasProductionSpec);
        render();
    } catch {
        if (count) count.textContent = 'Could not load the studio art bible right now.';
    }
}

searchInput?.addEventListener('input', render);
sectionSelect?.addEventListener('change', render);
tierSelect?.addEventListener('change', render);
filterForm?.addEventListener('reset', function afterReset() {
    requestAnimationFrame(render);
});
filterForm?.addEventListener('submit', function keepOnPage(event) {
    event.preventDefault();
});

boot();
