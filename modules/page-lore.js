// Dedicated Canonical Lore & Chronology page controller (lore.html).
import { BOOKS, bookHref, el, loadLore } from './catalog.js';
import { initColorSchemeToggle } from './theme.js';

initColorSchemeToggle();

const content = document.querySelector('#lore-content');

function render(loreData) {
    content.replaceChildren();

    const hero = document.createElement('header');
    hero.className = 'lore-hero';
    hero.append(el('p', loreData.eyebrow, 'character-eyebrow'));
    const h1 = el('h1', 'Canonical Lore & Chronology');
    h1.id = 'lore-guide-title';
    h1.tabIndex = -1;
    hero.append(h1, el('p', loreData.dek, 'lore-dek'));

    const jumpNav = document.createElement('nav');
    jumpNav.className = 'lore-jump-nav';
    jumpNav.setAttribute('aria-label', 'Lore sections');
    for (const [id, label] of [
        ['lore-timeline', 'Canonical Chronology'],
        ['lore-worlds', 'Worlds & Realms'],
        ['lore-guardrails', 'Continuity Guardrails']
    ]) {
        const btn = el('button', label, 'lore-jump-pill');
        btn.type = 'button';
        btn.addEventListener('click', function scrollToSection() {
            document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        jumpNav.append(btn);
    }
    const artLink = el('a', 'Open Studio Art Bible →', 'lore-jump-pill');
    artLink.href = './art-bible.html';
    jumpNav.append(artLink);
    hero.append(jumpNav);
    content.append(hero);

    // 1. Chronology Timeline
    const timelineSection = document.createElement('section');
    timelineSection.className = 'lore-section';
    timelineSection.id = 'lore-timeline';
    timelineSection.append(
        el('p', 'In-universe order of voyages', 'character-eyebrow'),
        el('h2', 'Canonical Chronology')
    );
    const list = document.createElement('ol');
    list.className = 'lore-timeline';
    for (const item of loreData.timeline || []) {
        const li = document.createElement('li');
        li.className = 'lore-timeline-item';
        li.append(
            el('p', item.era, 'character-eyebrow'),
            el('h3', item.title),
            el('p', item.summary)
        );
        if (item.storyId && BOOKS[item.storyId]) {
            const link = el('a', 'Read ' + BOOKS[item.storyId].title + ' →', 'character-text-link');
            link.href = bookHref(item.storyId);
            li.append(link);
        }
        list.append(li);
    }
    timelineSection.append(list);
    content.append(timelineSection);

    // 2. Worlds & Realms
    const worldsSection = document.createElement('section');
    worldsSection.className = 'lore-section';
    worldsSection.id = 'lore-worlds';
    worldsSection.append(
        el('p', 'Planets, galaxies, harbors & sanctuaries', 'character-eyebrow'),
        el('h2', 'Worlds, Realms & Vessels')
    );
    const worldGrid = document.createElement('div');
    worldGrid.className = 'lore-cards-grid';
    for (const w of loreData.worldsAndVessels || []) {
        const card = document.createElement('article');
        card.className = 'lore-info-card';
        card.append(
            el('p', w.category, 'character-eyebrow'),
            el('h3', w.name),
            el('p', w.summary)
        );
        worldGrid.append(card);
    }
    worldsSection.append(worldGrid);
    content.append(worldsSection);

    // 3. Continuity Guardrails
    const guardSection = document.createElement('section');
    guardSection.className = 'lore-section';
    guardSection.id = 'lore-guardrails';
    guardSection.append(
        el('p', 'Keeping every character & world faithful across future stories', 'character-eyebrow'),
        el('h2', 'Continuity & Art Direction Guardrails')
    );
    const guardGrid = document.createElement('div');
    guardGrid.className = 'lore-cards-grid';
    for (const g of loreData.guardrails || []) {
        const card = document.createElement('article');
        card.className = 'lore-info-card';
        card.append(el('h3', g.title), el('p', g.rule));
        guardGrid.append(card);
    }
    guardSection.append(guardGrid);
    content.append(guardSection);
}

async function boot() {
    try {
        const loreData = await loadLore();
        render(loreData);
    } catch {
        content.replaceChildren(el('p', 'The canonical lore guide could not load right now.'));
    }
}

boot();
