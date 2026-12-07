// Dedicated Studio Art Bible & Model Sheets page controller (art-bible.html).
import {
    SECTION_META,
    createEntryImage,
    el,
    getEntrySection,
    hasProductionSpec,
    loadCatalog,
    profileHref
} from './catalog.js';
import { initColorSchemeToggle } from './theme.js';

initColorSchemeToggle();

const grid = document.querySelector('#art-bible-grid');
const count = document.querySelector('#art-bible-count');

async function boot() {
    try {
        const all = await loadCatalog();
        const withSpec = all.filter(hasProductionSpec);
        const fragment = document.createDocumentFragment();

        for (const entry of withSpec) {
            const section = getEntrySection(entry);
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
                ? sheets.length + ' studio ' + (sheets.length === 1 ? 'piece' : 'pieces') + (stages.length ? ' · ' + stages.join(' · ') : '')
                : 'Canonical color palette & continuity spec (new model sheets queued)';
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

            body.append(el('span', 'Open art bible & sheets →', 'character-card-cta'));
            card.append(body);
            fragment.append(card);
        }

        grid.replaceChildren(fragment);
        if (count) {
            const withImages = withSpec.filter(function hasImgs(e) {
                return e.production.sheets && e.production.sheets.length > 0;
            }).length;
            count.textContent = withSpec.length + ' studio art bible specs (' + withImages + ' with illustrated model sheets, ' + (withSpec.length - withImages) + ' palette specs ready for illustration)';
        }
    } catch {
        if (count) count.textContent = 'Could not load the studio art bible right now.';
    }
}

boot();
