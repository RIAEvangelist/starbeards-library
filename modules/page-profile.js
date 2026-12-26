// Dedicated character / vessel / wonder profile page controller (character.html?id=<slug>).
import {
    BOOKS,
    SECTION_META,
    bookHref,
    createEntryImage,
    el,
    getEntrySection,
    hasProductionSpec,
    loadCatalog,
    profileHref
} from './catalog.js';
import { initColorSchemeToggle } from './theme.js';

initColorSchemeToggle();

const profile = document.querySelector('#character-profile');
const lightbox = document.querySelector('#art-lightbox');
const lightboxImage = document.querySelector('#art-lightbox-image');
const lightboxTitle = document.querySelector('#art-lightbox-title');
const lightboxCaption = document.querySelector('#art-lightbox-caption');
const lightboxStage = document.querySelector('#art-lightbox-stage');
const lightboxClose = document.querySelector('#art-lightbox-close');

const LIGHTBOX_PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function openLightbox(sheet) {
    if (!lightbox || !lightboxImage) return;
    lightboxImage.src = sheet.src;
    lightboxImage.alt = sheet.alt || sheet.title;
    lightboxStage.textContent = sheet.stage || 'Studio Art';
    lightboxTitle.textContent = sheet.title || '';
    lightboxCaption.textContent = sheet.caption || '';
    if (typeof lightbox.showModal === 'function') {
        lightbox.showModal();
    } else {
        lightbox.setAttribute('open', '');
    }
    lightboxClose?.focus();
}

if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', function closeBox() {
        lightbox.close();
    });
    lightbox.addEventListener('click', function backdropClose(event) {
        if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('close', function resetLightbox() {
        if (lightboxImage) {
            lightboxImage.src = LIGHTBOX_PLACEHOLDER;
            lightboxImage.alt = '';
        }
    });
}

function buildProductionSection(entry) {
    const prod = entry.production;
    if (!prod) return null;
    const section = document.createElement('section');
    section.className = 'production-studio';
    section.id = 'production-studio';
    section.setAttribute('aria-labelledby', 'production-studio-title');

    const header = document.createElement('div');
    header.className = 'production-studio-header';
    header.append(el('p', 'Studio Model Sheets & Continuity Spec', 'character-eyebrow'));
    const heading = el('h2', entry.name + ' — Art Bible & Reference Sheets');
    heading.id = 'production-studio-title';
    header.append(heading);
    if (prod.summary) {
        header.append(el('p', prod.summary, 'production-studio-dek'));
    }
    section.append(header);

    if (Array.isArray(prod.palette) && prod.palette.length) {
        const paletteBlock = document.createElement('div');
        paletteBlock.className = 'palette-block';
        paletteBlock.append(el('h3', 'Canonical Color Palette'));
        const swatches = document.createElement('div');
        swatches.className = 'palette-grid';
        for (const swatch of prod.palette) {
            const chip = document.createElement('div');
            chip.className = 'palette-swatch';
            const dot = document.createElement('span');
            dot.className = 'palette-chip-color';
            dot.style.backgroundColor = swatch.hex;
            dot.setAttribute('aria-hidden', 'true');
            const meta = document.createElement('div');
            meta.className = 'palette-chip-meta';
            meta.append(
                el('strong', swatch.name),
                el('code', swatch.hex, 'palette-hex'),
                el('span', swatch.usage, 'palette-usage')
            );
            chip.append(dot, meta);
            swatches.append(chip);
        }
        paletteBlock.append(swatches);
        section.append(paletteBlock);
    }

    if (Array.isArray(prod.sheets) && prod.sheets.length) {
        const galleryBlock = document.createElement('div');
        galleryBlock.className = 'sheet-gallery-block';

        const stages = ['All', ...new Set(prod.sheets.map(function stageOf(s) { return s.stage; }))];
        const filterBar = document.createElement('div');
        filterBar.className = 'sheet-stage-filters';
        filterBar.setAttribute('role', 'group');
        filterBar.setAttribute('aria-label', 'Filter studio sheets by stage');

        const gallery = document.createElement('div');
        gallery.className = 'sheet-gallery';

        function renderSheets(activeStage) {
            gallery.replaceChildren();
            for (const sheet of prod.sheets) {
                if (activeStage !== 'All' && sheet.stage !== activeStage) continue;
                const card = document.createElement('figure');
                card.className = 'sheet-card';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sheet-zoom-button';
                btn.setAttribute('aria-label', 'View full size: ' + sheet.title);
                const img = document.createElement('img');
                img.src = sheet.src;
                img.alt = sheet.alt || sheet.title;
                img.decoding = 'async';
                btn.append(img);
                btn.addEventListener('click', function onZoom() {
                    openLightbox(sheet);
                });
                const cap = document.createElement('figcaption');
                cap.append(
                    el('span', sheet.stage, 'sheet-stage-pill'),
                    el('strong', sheet.title),
                    el('p', sheet.caption)
                );
                card.append(btn, cap);
                gallery.append(card);
            }
        }

        if (stages.length > 2) {
            for (const stage of stages) {
                const btn = el('button', stage, 'sheet-filter-btn' + (stage === 'All' ? ' is-active' : ''));
                btn.type = 'button';
                btn.setAttribute('aria-pressed', stage === 'All' ? 'true' : 'false');
                btn.addEventListener('click', function onStageClick() {
                    for (const sibling of filterBar.querySelectorAll('.sheet-filter-btn')) {
                        const active = sibling === btn;
                        sibling.classList.toggle('is-active', active);
                        sibling.setAttribute('aria-pressed', active ? 'true' : 'false');
                    }
                    renderSheets(stage);
                });
                filterBar.append(btn);
            }
            galleryBlock.append(filterBar);
        }

        renderSheets('All');
        galleryBlock.append(gallery);
        section.append(galleryBlock);
    }

    if (Array.isArray(prod.guardrails) && prod.guardrails.length) {
        const guardBlock = document.createElement('div');
        guardBlock.className = 'production-guardrails';
        guardBlock.append(el('h3', 'Visual Continuity Guardrails'));
        const list = document.createElement('ul');
        for (const rule of prod.guardrails) {
            list.append(el('li', rule));
        }
        guardBlock.append(list);
        section.append(guardBlock);
    }

    return section;
}

function renderProfile(entry, allEntries) {
    const sectionKey = getEntrySection(entry);
    const meta = SECTION_META[sectionKey] || SECTION_META.character;

    profile.replaceChildren();

    const topNav = document.createElement('div');
    topNav.className = 'profile-top-links';
    const back = el('a', meta.backLabel, 'character-text-link');
    back.href = './' + meta.page;
    topNav.append(back);
    if (hasProductionSpec(entry)) {
        const bibleLink = el('a', 'Studio Art Bible →', 'character-text-link');
        bibleLink.href = './art-bible.html';
        topNav.append(bibleLink);
    }

    const heading = document.createElement('header');
    heading.className = 'character-profile-heading';
    heading.append(el('p', meta.singular + ' · ' + entry.role, 'character-eyebrow'));
    const title = el('h1', entry.name);
    title.id = 'character-profile-title';
    title.tabIndex = -1;
    heading.append(title, el('p', entry.summary, 'character-profile-dek'));

    const columns = document.createElement('div');
    columns.className = 'character-profile-columns';

    const prose = document.createElement('div');
    prose.className = 'character-prose';

    const established = document.createElement('section');
    established.append(el('h2', 'In the stories'));
    for (const paragraph of entry.established || []) {
        established.append(el('p', paragraph));
    }

    const backstory = document.createElement('section');
    backstory.className = 'character-backstory';
    backstory.append(
        el('p', 'New fictional worldbuilding', 'character-eyebrow'),
        el('h2', 'Beyond the pages')
    );
    for (const paragraph of entry.backstory || []) {
        backstory.append(el('p', paragraph));
    }
    prose.append(established, backstory);

    const aside = document.createElement('aside');
    aside.className = 'character-profile-aside';

    const figure = document.createElement('figure');
    figure.append(createEntryImage(entry, 'character-profile-image'));
    const captionText = entry.portraitFocusNote
        ? entry.portraitFocusNote + ' — ' + (entry.imageAlt || entry.name)
        : (entry.imageAlt || 'This entry is known through the written stories.');
    figure.append(el('figcaption', captionText));
    aside.append(figure);

    const look = document.createElement('section');
    look.append(el('h2', 'Look and manner'), el('p', entry.appearance));
    aside.append(look);

    if (entry.relationships && entry.relationships.length) {
        const connections = document.createElement('section');
        connections.append(el('h2', 'Connections'));
        const list = document.createElement('dl');
        const byName = new Map(allEntries.map(function mapName(item) {
            return [item.name.toLocaleLowerCase(), item];
        }));
        for (const relation of entry.relationships) {
            const dt = document.createElement('dt');
            const matched = byName.get(relation.name.toLocaleLowerCase());
            if (matched && matched.id !== entry.id) {
                const relLink = el('a', relation.name, 'character-text-link');
                relLink.href = profileHref(matched.id);
                dt.append(relLink);
            } else {
                dt.textContent = relation.name;
            }
            list.append(dt, el('dd', relation.detail));
        }
        connections.append(list);
        aside.append(connections);
    }

    if (entry.storyIds && entry.storyIds.length) {
        const stories = document.createElement('section');
        stories.className = 'character-story-links';
        stories.append(el('h2', 'Read their stories'));
        for (const storyId of entry.storyIds) {
            const book = BOOKS[storyId];
            if (!book) continue;
            const link = el('a', book.title + ' →');
            link.href = bookHref(storyId);
            stories.append(link);
        }
        aside.append(stories);
    }

    columns.append(prose, aside);

    const details = document.createElement('details');
    details.className = 'character-references';
    details.append(el('summary', 'Story references and canon notes'));
    const refs = document.createElement('ul');
    for (const source of entry.sources || []) {
        const book = BOOKS[source.storyId];
        refs.append(el('li', (book ? book.title : source.storyId) + ' — ' + source.location));
    }
    details.append(refs);
    for (const note of entry.notes || []) {
        details.append(el('p', note));
    }

    const productionSection = buildProductionSection(entry);
    if (productionSection) {
        profile.append(topNav, heading, columns, productionSection, details);
    } else {
        profile.append(topNav, heading, columns, details);
    }

    document.title = entry.name + ' | Starbeard’s Field Guide';
}

function renderNotFound(id) {
    profile.replaceChildren();
    const back = el('a', '← Back to all characters', 'character-text-link');
    back.href = './characters.html';
    const title = el('h1', 'Entry not found');
    title.id = 'character-profile-title';
    title.tabIndex = -1;
    const message = el(
        'p',
        id
            ? 'No entry matching “' + id + '” was found in Starbeard’s Library.'
            : 'Choose a character, ship, or wonder from the guide to open their profile.'
    );
    profile.append(back, title, message);
}

async function boot() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || window.location.hash.replace(/^#/, '');
    try {
        const all = await loadCatalog();
        const found = all.find(function matchId(item) {
            return item.id === id;
        });
        if (!found) {
            renderNotFound(id);
            return;
        }
        renderProfile(found, all);
    } catch {
        profile.replaceChildren(el('p', 'Could not load this profile right now. Please try again.'));
    }
}

boot();
