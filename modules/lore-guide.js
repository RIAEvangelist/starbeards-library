// Renders the Canonical Lore & Studio Art Bible view (#lore).
export function createLoreGuide(books, getCharacters) {
    const view = document.querySelector('#lore-view');
    const scroller = document.querySelector('#lore-scroll');
    const content = document.querySelector('#lore-content');
    const controller = new AbortController();
    let loreData = null;
    let loading = null;
    let savedScroll = 0;

    function el(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined && text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function render() {
        if (!loreData) return;
        content.replaceChildren();

        const hero = document.createElement('header');
        hero.className = 'lore-hero';
        hero.append(el('p', loreData.eyebrow, 'character-eyebrow'));
        const h1 = el('h1', loreData.title);
        h1.id = 'lore-guide-title';
        h1.tabIndex = -1;
        hero.append(h1, el('p', loreData.dek, 'lore-dek'));

        const jumpNav = document.createElement('nav');
        jumpNav.className = 'lore-jump-nav';
        jumpNav.setAttribute('aria-label', 'Lore sections');
        for (const [id, label] of [
            ['lore-sheets', 'Studio Model Sheets'],
            ['lore-timeline', 'Canonical Chronology'],
            ['lore-worlds', 'Worlds & Vessels'],
            ['lore-guardrails', 'Continuity Guardrails']
        ]) {
            const btn = el('button', label, 'lore-jump-pill');
            btn.type = 'button';
            btn.addEventListener('click', function scrollToSection() {
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            jumpNav.append(btn);
        }
        hero.append(jumpNav);
        content.append(hero);

        // 1. Studio Model Sheets index (live from character JSONs!)
        const sheetsSection = document.createElement('section');
        sheetsSection.className = 'lore-section';
        sheetsSection.id = 'lore-sheets';
        sheetsSection.append(
            el('p', 'Consistent character art across future stories', 'character-eyebrow'),
            el('h2', 'Character Studio Model Sheets'),
            el('p', 'Open any character below to inspect their penciled turnaround and expression sheets, loose ink/watercolor/pastel rough studies, polished character pieces, and exact canonical color palettes.', 'lore-section-intro')
        );

        const allChars = getCharacters ? getCharacters() : [];
        const withSheets = allChars.filter(function hasProd(c) {
            return c.production && (
                (Array.isArray(c.production.sheets) && c.production.sheets.length > 0)
                || (Array.isArray(c.production.palette) && c.production.palette.length > 0)
            );
        });

        if (withSheets.length) {
            const grid = document.createElement('div');
            grid.className = 'lore-sheets-grid';
            for (const c of withSheets) {
                const card = document.createElement('a');
                card.className = 'lore-sheet-card';
                card.href = '#character/' + c.id;

                const img = document.createElement('img');
                img.className = 'lore-sheet-thumb';
                img.src = c.image;
                img.alt = c.imageAlt || c.name;
                img.loading = 'lazy';
                img.style.objectPosition = c.imagePosition || 'center';
                card.append(img);

                const body = document.createElement('div');
                body.className = 'lore-sheet-body';
                body.append(el('p', c.role, 'character-eyebrow'));
                body.append(el('h3', c.name));

                const sheetsCount = c.production.sheets ? c.production.sheets.length : 0;
                const stages = [...new Set((c.production.sheets || []).map(function stageOf(s) { return s.stage; }))];
                const metaText = sheetsCount
                    ? sheetsCount + ' studio ' + (sheetsCount === 1 ? 'piece' : 'pieces') + (stages.length ? ' · ' + stages.join(' · ') : '')
                    : 'Canonical palette & visual spec';
                body.append(el('p', metaText, 'lore-sheet-meta'));

                if (c.production.palette && c.production.palette.length) {
                    const dots = document.createElement('div');
                    dots.className = 'lore-swatch-strip';
                    dots.setAttribute('aria-label', c.name + ' canonical color palette');
                    for (const sw of c.production.palette.slice(0, 6)) {
                        const chip = document.createElement('span');
                        chip.className = 'lore-swatch-dot';
                        chip.style.backgroundColor = sw.hex;
                        chip.title = sw.name + ' (' + sw.hex + ')';
                        dots.append(chip);
                    }
                    body.append(dots);
                }

                body.append(el('span', 'Open model sheet →', 'character-card-cta'));
                card.append(body);
                grid.append(card);
            }
            sheetsSection.append(grid);
        } else {
            sheetsSection.append(el('p', 'Character model sheets are being loaded from the field guide.', 'lore-section-intro'));
        }
        content.append(sheetsSection);

        // 2. Chronology Timeline
        const timelineSection = document.createElement('section');
        timelineSection.className = 'lore-section';
        timelineSection.id = 'lore-timeline';
        timelineSection.append(
            el('p', 'Supported story sequence', 'character-eyebrow'),
            el('h2', 'Canonical Chronology')
        );
        const ol = document.createElement('ol');
        ol.className = 'lore-timeline';
        for (const item of loreData.timeline) {
            const li = document.createElement('li');
            li.className = 'lore-timeline-item';
            li.append(el('p', item.era, 'character-eyebrow'));
            li.append(el('h3', item.title));
            li.append(el('p', item.summary));
            if (item.storyId && books[item.storyId]) {
                const link = el('a', 'Read ' + books[item.storyId].title + ' →', 'character-text-link');
                link.href = '#book/' + item.storyId;
                li.append(link);
            }
            ol.append(li);
        }
        timelineSection.append(ol);
        content.append(timelineSection);

        // 3. Worlds & Vessels
        const worldsSection = document.createElement('section');
        worldsSection.className = 'lore-section';
        worldsSection.id = 'lore-worlds';
        worldsSection.append(
            el('p', 'Atlas of galaxies, planets & ships', 'character-eyebrow'),
            el('h2', 'Worlds & Vessels')
        );
        const wGrid = document.createElement('div');
        wGrid.className = 'lore-cards-grid';
        for (const w of loreData.worldsAndVessels) {
            const card = document.createElement('article');
            card.className = 'lore-info-card';
            card.append(el('p', w.category, 'character-eyebrow'));
            card.append(el('h3', w.name));
            card.append(el('p', w.summary));
            wGrid.append(card);
        }
        worldsSection.append(wGrid);
        content.append(worldsSection);

        // 4. Continuity Guardrails
        const rulesSection = document.createElement('section');
        rulesSection.className = 'lore-section';
        rulesSection.id = 'lore-guardrails';
        rulesSection.append(
            el('p', 'Visual & narrative rules for every new adventure', 'character-eyebrow'),
            el('h2', 'Continuity Guardrails')
        );
        const rGrid = document.createElement('div');
        rGrid.className = 'lore-cards-grid';
        for (const g of loreData.guardrails) {
            const card = document.createElement('article');
            card.className = 'lore-info-card lore-rule-card';
            card.append(el('h3', g.title));
            card.append(el('p', g.rule));
            rGrid.append(card);
        }
        rulesSection.append(rGrid);
        content.append(rulesSection);
    }

    async function load() {
        if (loading) return loading;
        loading = fetch('./manuscripts/canon/lore.json', { signal: controller.signal })
            .then(function checkResp(resp) {
                if (!resp.ok) throw new Error('Lore file unavailable (' + resp.status + ')');
                return resp.json();
            })
            .then(function store(data) {
                loreData = data;
                if (!view.hidden) render();
            })
            .catch(function onErr(err) {
                if (err.name === 'AbortError') return;
                console.error(err);
                content.replaceChildren(el('p', 'Could not load the canonical lore guide. Your books remain available in the library.'));
            })
            .finally(function done() {
                loading = null;
            });
        return loading;
    }

    function show() {
        view.hidden = false;
        document.body.classList.add('is-lore');
        document.title = 'Canonical Lore & Art Bible | Starbeard’s Library';
        if (loreData) {
            render();
            scroller.scrollTop = savedScroll;
            document.querySelector('#lore-guide-title')?.focus({ preventScroll: true });
        } else {
            content.replaceChildren(el('p', 'Opening the canonical lore & art bible…', 'character-count'));
            load().then(function focusAfterLoad() {
                if (!view.hidden) {
                    scroller.scrollTop = savedScroll;
                    document.querySelector('#lore-guide-title')?.focus({ preventScroll: true });
                }
            });
        }
    }

    function hide() {
        if (!view.hidden) savedScroll = scroller.scrollTop;
        view.hidden = true;
        document.body.classList.remove('is-lore');
    }

    function refresh() {
        if (loreData && !view.hidden) render();
    }

    window.addEventListener('pagehide', function onHide(event) {
        if (!event.persisted) controller.abort();
    });

    return { show, hide, refresh };
}
