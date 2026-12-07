// Shared directory controller for characters.html, vessels.html, plants.html, places.html, and cosmos.html.
import {
    BOOKS,
    createEntryImage,
    el,
    getEntrySection,
    hasCustomModelSheets,
    hasModelSheets,
    loadCatalog,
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

let entries = [];

function populateFilterOptions() {
    if (!filterSelect) return;
    if (pageKind === 'character') {
        const sheetOpt = el('option', 'Characters with Studio Model Sheets');
        sheetOpt.value = '__custom_sheets__';
        const soloOpt = el('option', 'Characters with dedicated solo portraits');
        soloOpt.value = '__solo_portrait__';
        const newOpt = el('option', 'New Horizons & Expanded Crew');
        newOpt.value = '__new_horizons__';
        filterSelect.append(sheetOpt, soloOpt, newOpt);
    } else if (pageKind === 'place') {
        const placeOpt = el('option', 'Places, Sanctuaries & Stations');
        placeOpt.value = '__kind_place__';
        const groupOpt = el('option', 'Communities, Crews & Traditions');
        groupOpt.value = '__kind_group__';
        filterSelect.append(placeOpt, groupOpt);
    } else if (pageKind === 'cosmos') {
        const planetOpt = el('option', 'Planets & Moons');
        planetOpt.value = '__kind_planet__';
        const phenOpt = el('option', 'Stars, Belts & Galactic Phenomena');
        phenOpt.value = '__kind_phenomenon__';
        filterSelect.append(planetOpt, phenOpt);
    }
    for (const [id, book] of Object.entries(BOOKS)) {
        const opt = el('option', book.title);
        opt.value = id;
        filterSelect.append(opt);
    }
}

function matchesPage(entry) {
    return getEntrySection(entry) === pageKind;
}

function ctaLabel(entry) {
    const section = getEntrySection(entry);
    if (section === 'vessel') return 'Inspect ' + entry.name + ' →';
    if (section === 'plant') return 'Study ' + entry.name + ' →';
    if (section === 'place') return 'Visit ' + entry.name + ' →';
    if (section === 'cosmos') return 'Chart ' + entry.name + ' →';
    return 'Meet ' + entry.name + ' →';
}

function nounLabel(visible) {
    if (pageKind === 'vessel') return visible === 1 ? 'vessel & starship profile' : 'vessels & starships';
    if (pageKind === 'plant') return visible === 1 ? 'living plant & flora profile' : 'living plants & flora';
    if (pageKind === 'place') return visible === 1 ? 'place or community profile' : 'places, sanctuaries & communities';
    if (pageKind === 'cosmos') return visible === 1 ? 'planet or cosmic profile' : 'planets, moons & galactic wonders';
    return visible === 1 ? 'character profile' : 'character profiles';
}

function renderCards() {
    if (!grid) return;
    const query = (search?.value || '').toLocaleLowerCase().trim();
    const filterVal = filterSelect?.value || '';
    const fragment = document.createDocumentFragment();
    let visible = 0;

    for (const entry of entries) {
        let matchesFilter = true;
        if (filterVal === '__custom_sheets__') {
            matchesFilter = hasCustomModelSheets(entry);
        } else if (filterVal === '__solo_portrait__') {
            matchesFilter = Boolean(entry.image && entry.image.startsWith('assets/characters/') && !entry.portraitNeedsSolo);
        } else if (filterVal === '__new_horizons__') {
            matchesFilter = Boolean(entry.newHorizons || (entry.storyIds || []).includes('newHorizons') || !(entry.storyIds && entry.storyIds.length));
        } else if (filterVal === '__kind_place__') {
            matchesFilter = entry.kind === 'place';
        } else if (filterVal === '__kind_group__') {
            matchesFilter = entry.kind === 'group';
        } else if (filterVal === '__kind_planet__') {
            matchesFilter = entry.kind === 'planet' || /moon/i.test(entry.name);
        } else if (filterVal === '__kind_phenomenon__') {
            matchesFilter = entry.kind === 'phenomenon' || (entry.kind === 'cosmos' && !/moon/i.test(entry.name));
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
            mediaWrap.append(el('span', entry.portraitFocusNote, 'character-focus-pill'));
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

        if (hasCustomModelSheets(entry)) {
            footerRow.append(el('span', '✦ ' + entry.production.sheets.length + ' Studio Sheets', 'character-sheet-badge'));
        } else if (hasModelSheets(entry)) {
            const plateCount = entry.production.sheets.length;
            footerRow.append(el('span', '✦ Art Spec · ' + plateCount + (plateCount === 1 ? ' Plate' : ' Plates'), 'character-sheet-badge'));
        }

        copy.append(footerRow);
        card.append(copy);
        fragment.append(card);
        visible += 1;
    }

    grid.replaceChildren(fragment);
    if (count) {
        const noun = nounLabel(visible);
        count.textContent = visible === entries.length
            ? visible + ' ' + noun + ' — each with deep-dive lore, color palette & art plates'
            : 'Showing ' + visible + ' of ' + entries.length + ' ' + noun;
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
