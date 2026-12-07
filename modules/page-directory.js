// Shared directory controller for characters.html, vessels.html, and wonders.html.
import {
    BOOKS,
    SECTION_META,
    createEntryImage,
    el,
    getEntrySection,
    hasModelSheets,
    hasProductionSpec,
    loadCatalog,
    loadLore,
    profileHref
} from './catalog.js';
import { initColorSchemeToggle } from './theme.js';

initColorSchemeToggle();

const pageKind = document.body.dataset.catalogPage || 'character';
const grid = document.querySelector('#catalog-grid');
const search = document.querySelector('#catalog-search');
const filterSelect = document.querySelector('#catalog-filter');
const filterForm = document.querySelector('#catalog-filters');
const count = document.querySelector('#catalog-count');
const retry = document.querySelector('#catalog-retry');
const extraSection = document.querySelector('#vessels-canon-list');

let entries = [];

function populateFilterOptions() {
    if (!filterSelect) return;
    if (pageKind === 'character') {
        const sheetOpt = el('option', 'Characters with Studio Art Bible sheets');
        sheetOpt.value = '__model_sheets__';
        const soloOpt = el('option', 'Characters with dedicated solo portraits');
        soloOpt.value = '__solo_portrait__';
        const newOpt = el('option', 'New Horizons & Expanded Crew');
        newOpt.value = '__new_horizons__';
        filterSelect.append(sheetOpt, soloOpt, newOpt);
        for (const [id, book] of Object.entries(BOOKS)) {
            const opt = el('option', book.title);
            opt.value = id;
            filterSelect.append(opt);
        }
    } else if (pageKind === 'wonders') {
        const commOpt = el('option', 'Communities, Crews & Traditions');
        commOpt.value = '__section_community__';
        const wonderOpt = el('option', 'Living Flora, Moons & Celestial Wonders');
        wonderOpt.value = '__section_wonder__';
        filterSelect.append(commOpt, wonderOpt);
        for (const [id, book] of Object.entries(BOOKS)) {
            const opt = el('option', book.title);
            opt.value = id;
            filterSelect.append(opt);
        }
    }
}

function matchesPage(entry) {
    const section = getEntrySection(entry);
    if (pageKind === 'character') return section === 'character';
    if (pageKind === 'vessel') return section === 'vessel';
    if (pageKind === 'wonders') return section === 'community' || section === 'wonder';
    return true;
}

function ctaLabel(entry) {
    const section = getEntrySection(entry);
    if (section === 'vessel') return 'Inspect ' + entry.name + ' →';
    if (section === 'community' || section === 'wonder') return 'Explore ' + entry.name + ' →';
    return 'Meet ' + entry.name + ' →';
}

function renderCards() {
    if (!grid) return;
    const query = (search?.value || '').toLocaleLowerCase().trim();
    const filterVal = filterSelect?.value || '';
    const fragment = document.createDocumentFragment();
    let visible = 0;

    for (const entry of entries) {
        const section = getEntrySection(entry);
        let matchesFilter = true;
        if (filterVal === '__model_sheets__') {
            matchesFilter = hasProductionSpec(entry);
        } else if (filterVal === '__solo_portrait__') {
            matchesFilter = Boolean(entry.image && entry.image.startsWith('assets/characters/') && !entry.portraitNeedsSolo);
        } else if (filterVal === '__new_horizons__') {
            matchesFilter = Boolean(entry.newHorizons || (entry.storyIds || []).includes('newHorizons') || !(entry.storyIds && entry.storyIds.length));
        } else if (filterVal === '__section_community__') {
            matchesFilter = section === 'community';
        } else if (filterVal === '__section_wonder__') {
            matchesFilter = section === 'wonder';
        } else if (filterVal) {
            matchesFilter = (entry.storyIds || []).includes(filterVal);
        }

        const searchable = [
            entry.name,
            entry.role,
            entry.summary,
            ...(entry.aliases || []),
            ...(entry.established || []),
            ...(entry.backstory || [])
        ].join(' ').toLocaleLowerCase();

        if (!matchesFilter || (query && !searchable.includes(query))) continue;

        const card = document.createElement('a');
        card.className = 'character-card';
        card.href = profileHref(entry.id);

        const mediaWrap = document.createElement('div');
        mediaWrap.className = 'character-card-media';
        mediaWrap.append(createEntryImage(entry, 'character-card-image'));

        if (entry.portraitFocusNote) {
            const focusTag = el('span', entry.portraitFocusNote, 'character-focus-pill');
            mediaWrap.append(focusTag);
        }
        card.append(mediaWrap);

        const copy = document.createElement('div');
        copy.className = 'character-card-copy';
        copy.append(el('p', entry.role, 'character-eyebrow'));
        copy.append(el('h2', entry.name));
        copy.append(el('p', entry.summary));

        const footerRow = document.createElement('div');
        footerRow.className = 'character-card-footer';
        footerRow.append(el('span', ctaLabel(entry), 'character-card-cta'));

        if (hasModelSheets(entry)) {
            footerRow.append(el('span', '✦ ' + entry.production.sheets.length + ' Studio Sheets', 'character-sheet-badge'));
        } else if (hasProductionSpec(entry)) {
            footerRow.append(el('span', '✦ Art Spec', 'character-sheet-badge'));
        } else if (pageKind === 'wonders') {
            footerRow.append(el('span', SECTION_META[section].singular, 'character-sheet-badge'));
        }

        copy.append(footerRow);
        card.append(copy);
        fragment.append(card);
        visible += 1;
    }

    grid.replaceChildren(fragment);
    if (count) {
        const noun = pageKind === 'vessel'
            ? (visible === 1 ? 'featured vessel' : 'featured vessels')
            : pageKind === 'wonders'
                ? (visible === 1 ? 'living wonder or community' : 'living wonders & communities')
                : (visible === 1 ? 'character profile' : 'character profiles');
        count.textContent = visible === entries.length
            ? visible + ' ' + noun
            : 'Showing ' + visible + ' of ' + entries.length + ' ' + noun;
    }
}

async function renderExtraVesselsLore() {
    if (!extraSection) return;
    try {
        const lore = await loadLore();
        const vesselLore = (lore.worldsAndVessels || []).filter(function isShip(item) {
            return /ship|vessel|harbor|cruiser|shuttle/i.test((item.category || '') + ' ' + (item.name || ''));
        });
        if (!vesselLore.length) return;
        const gridEl = document.createElement('div');
        gridEl.className = 'lore-cards-grid';
        for (const item of vesselLore) {
            const card = document.createElement('article');
            card.className = 'lore-info-card';
            card.append(
                el('p', item.category, 'character-eyebrow'),
                el('h3', item.name),
                el('p', item.summary)
            );
            gridEl.append(card);
        }
        extraSection.replaceChildren(gridEl);
    } catch {
        // Non-fatal optional enrichment.
    }
}

async function boot() {
    populateFilterOptions();
    try {
        if (retry) retry.hidden = true;
        if (count) count.textContent = 'Opening the guide…';
        const all = await loadCatalog();
        entries = all.filter(matchesPage);
        renderCards();
        await renderExtraVesselsLore();
    } catch {
        if (count) count.textContent = 'This guide could not open right now. Please try again.';
        if (retry) retry.hidden = false;
    }
}

search?.addEventListener('input', renderCards);
filterSelect?.addEventListener('change', renderCards);
filterForm?.addEventListener('reset', function afterReset() {
    requestAnimationFrame(renderCards);
});
filterForm?.addEventListener('submit', function keepOnPage(event) {
    event.preventDefault();
});
retry?.addEventListener('click', boot);

boot();
