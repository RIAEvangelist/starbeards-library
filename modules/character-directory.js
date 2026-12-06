// This library owns its fictional cast, story references, studio model sheets and profile presentation.
export function createCharacterDirectory(books, onCharactersLoaded) {
    const view = document.querySelector('#character-view');
    const directory = document.querySelector('#character-directory');
    const profile = document.querySelector('#character-profile');
    const scroller = document.querySelector('#character-scroll');
    const grid = document.querySelector('#character-grid');
    const search = document.querySelector('#character-search');
    const storyFilter = document.querySelector('#character-story');
    const count = document.querySelector('#character-count');
    const retry = document.querySelector('#character-retry');
    const lightbox = document.querySelector('#art-lightbox');
    const lightboxImage = document.querySelector('#art-lightbox-image');
    const lightboxTitle = document.querySelector('#art-lightbox-title');
    const lightboxCaption = document.querySelector('#art-lightbox-caption');
    const lightboxStage = document.querySelector('#art-lightbox-stage');
    const lightboxClose = document.querySelector('#art-lightbox-close');
    const controller = new AbortController();
    const sources = ['core', 'early-supporting', 'origins', 'later-supporting'];
    let characters = null;
    let loading = null;
    let selectedId = '';
    let directoryScroll = 0;

    const sheetOption = document.createElement('option');
    sheetOption.value = '__model_sheets__';
    sheetOption.textContent = 'Characters with studio model sheets';
    storyFilter.append(sheetOption);

    const newHorizonsOption = document.createElement('option');
    newHorizonsOption.value = '__new_horizons__';
    newHorizonsOption.textContent = 'New Horizons & Expanded Crew';
    storyFilter.append(newHorizonsOption);

    for (const [id, book] of Object.entries(books)) {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = book.title;
        storyFilter.append(option);
    }

    function textElement(tag, text, className) {
        const element = document.createElement(tag);
        element.textContent = text;
        if (className) element.className = className;
        return element;
    }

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
    }

    function characterImage(character, className) {
        if (!character.image) {
            const symbol = textElement('div', '✦', className + ' character-symbol');
            symbol.setAttribute('aria-hidden', 'true');
            return symbol;
        }
        const image = document.createElement('img');
        image.className = className;
        image.src = character.image;
        image.alt = character.imageAlt;
        image.loading = 'lazy';
        image.style.objectPosition = character.imagePosition || 'center';
        return image;
    }

    function hasModelSheets(character) {
        return Boolean(character.production && Array.isArray(character.production.sheets) && character.production.sheets.length > 0);
    }

    function renderCards() {
        if (!characters) return;
        const query = search.value.toLocaleLowerCase().trim();
        const filterVal = storyFilter.value;
        const fragment = document.createDocumentFragment();
        let visible = 0;
        for (const character of characters) {
            let matchesStory = true;
            if (filterVal === '__model_sheets__') {
                matchesStory = hasModelSheets(character);
            } else if (filterVal === '__new_horizons__') {
                matchesStory = Boolean(character.newHorizons || (character.storyIds || []).includes('newHorizons') || !(character.storyIds && character.storyIds.length));
            } else if (filterVal) {
                matchesStory = (character.storyIds || []).includes(filterVal);
            }
            const searchable = [character.name, character.role, character.summary, ...(character.aliases || []), ...character.established, ...character.backstory].join(' ').toLocaleLowerCase();
            if (!matchesStory || (query && !searchable.includes(query))) continue;
            const card = document.createElement('a');
            card.className = 'character-card';
            card.href = '#character/' + character.id;
            card.append(characterImage(character, 'character-card-image'));
            const copy = document.createElement('div');
            copy.className = 'character-card-copy';
            copy.append(textElement('p', character.role, 'character-eyebrow'));
            copy.append(textElement('h2', character.name));
            copy.append(textElement('p', character.summary));
            const footerRow = document.createElement('div');
            footerRow.className = 'character-card-footer';
            footerRow.append(textElement('span', 'Meet ' + character.name + ' →', 'character-card-cta'));
            if (hasModelSheets(character)) {
                footerRow.append(textElement('span', 'Art sheets ✦', 'character-sheet-badge'));
            }
            copy.append(footerRow);
            card.append(copy);
            fragment.append(card);
            visible += 1;
        }
        grid.replaceChildren(fragment);
        count.textContent = visible
            ? visible + ' character and community ' + (visible === 1 ? 'profile' : 'profiles') + (filterVal ? ' matching this filter' : ' across the library')
            : 'No characters found. Try another name or choose a different story.';
    }

    function paragraphSection(title, paragraphs, className) {
        const section = document.createElement('section');
        section.className = className || '';
        section.append(textElement('h2', title));
        for (const paragraph of paragraphs) section.append(textElement('p', paragraph));
        return section;
    }

    function renderProductionStudio(character) {
        const prod = character.production;
        if (!prod) return null;
        const section = document.createElement('section');
        section.className = 'production-studio';
        section.setAttribute('aria-labelledby', 'studio-sheets-heading');

        const intro = document.createElement('div');
        intro.className = 'production-studio-header';
        intro.append(textElement('p', 'Studio Model Sheets & Continuity Spec', 'character-eyebrow'));
        const heading = textElement('h2', character.name + ' — Art Bible & Character Sheets');
        heading.id = 'studio-sheets-heading';
        intro.append(heading);
        if (prod.summary) {
            intro.append(textElement('p', prod.summary, 'production-studio-dek'));
        }
        section.append(intro);

        if (Array.isArray(prod.palette) && prod.palette.length) {
            const palWrap = document.createElement('div');
            palWrap.className = 'palette-block';
            palWrap.append(textElement('h3', 'Canonical Color Palette'));
            const palGrid = document.createElement('div');
            palGrid.className = 'palette-grid';
            for (const sw of prod.palette) {
                const chip = document.createElement('div');
                chip.className = 'palette-swatch';
                const colorBox = document.createElement('span');
                colorBox.className = 'palette-chip-color';
                colorBox.style.backgroundColor = sw.hex;
                colorBox.setAttribute('aria-hidden', 'true');
                const meta = document.createElement('div');
                meta.className = 'palette-chip-meta';
                meta.append(
                    textElement('strong', sw.name),
                    textElement('code', sw.hex, 'palette-hex'),
                    textElement('span', sw.usage || '', 'palette-usage')
                );
                chip.append(colorBox, meta);
                palGrid.append(chip);
            }
            palWrap.append(palGrid);
            section.append(palWrap);
        }

        if (Array.isArray(prod.sheets) && prod.sheets.length) {
            const galleryWrap = document.createElement('div');
            galleryWrap.className = 'sheet-gallery-block';

            const stages = ['All', ...new Set(prod.sheets.map(function getStage(s) { return s.stage; }))];
            const filterBar = document.createElement('div');
            filterBar.className = 'sheet-stage-filters';
            filterBar.setAttribute('role', 'group');
            filterBar.setAttribute('aria-label', 'Filter studio art by stage');

            const cardsContainer = document.createElement('div');
            cardsContainer.className = 'sheet-gallery';

            function renderGallery(activeStage) {
                cardsContainer.replaceChildren();
                const items = activeStage === 'All'
                    ? prod.sheets
                    : prod.sheets.filter(function matchStage(s) { return s.stage === activeStage; });
                for (const sheet of items) {
                    const fig = document.createElement('figure');
                    fig.className = 'sheet-card';
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'sheet-zoom-button';
                    btn.setAttribute('aria-label', 'Inspect full size: ' + sheet.title);
                    const img = document.createElement('img');
                    img.src = sheet.src;
                    img.alt = sheet.alt || sheet.title;
                    img.loading = 'lazy';
                    btn.append(img);
                    btn.addEventListener('click', function onZoom() {
                        openLightbox(sheet);
                    });
                    const cap = document.createElement('figcaption');
                    cap.append(
                        textElement('span', sheet.stage, 'sheet-stage-pill'),
                        textElement('strong', sheet.title),
                        textElement('p', sheet.caption || '')
                    );
                    fig.append(btn, cap);
                    cardsContainer.append(fig);
                }
            }

            if (stages.length > 2) {
                for (const st of stages) {
                    const btn = textElement('button', st, st === 'All' ? 'sheet-filter-btn is-active' : 'sheet-filter-btn');
                    btn.type = 'button';
                    btn.setAttribute('aria-pressed', st === 'All' ? 'true' : 'false');
                    btn.addEventListener('click', function onStageClick() {
                        for (const sibling of filterBar.children) {
                            const active = sibling === btn;
                            sibling.classList.toggle('is-active', active);
                            sibling.setAttribute('aria-pressed', String(active));
                        }
                        renderGallery(st);
                    });
                    filterBar.append(btn);
                }
                galleryWrap.append(filterBar);
            }

            renderGallery('All');
            galleryWrap.append(cardsContainer);
            section.append(galleryWrap);
        }

        if (Array.isArray(prod.guardrails) && prod.guardrails.length) {
            const rulesWrap = document.createElement('div');
            rulesWrap.className = 'production-guardrails';
            rulesWrap.append(textElement('h3', 'Model Consistency Notes'));
            const ul = document.createElement('ul');
            for (const rule of prod.guardrails) ul.append(textElement('li', rule));
            rulesWrap.append(ul);
            section.append(rulesWrap);
        }

        return section;
    }

    function renderProfile() {
        const legacyIdMap = { 'mysterious-little-companion': 'star', 'blaze': 'starblaze' };
        const lookupId = legacyIdMap[selectedId] || selectedId;
        const character = characters.find(function findCharacter(record) {
            return record.id === lookupId;
        });
        profile.replaceChildren();
        const topLinks = document.createElement('div');
        topLinks.className = 'profile-top-links';
        const back = textElement('a', '← All characters', 'character-text-link');
        back.href = '#characters';
        const loreLink = textElement('a', 'Canonical lore & art bible →', 'character-text-link');
        loreLink.href = '#lore';
        topLinks.append(back, loreLink);
        profile.append(topLinks);

        if (!character) {
            const title = textElement('h1', 'That character is still beyond our map.');
            title.id = 'character-profile-title';
            title.tabIndex = -1;
            profile.append(title, textElement('p', 'Choose a character from the field guide to keep exploring.'));
            return;
        }
        document.title = character.name + ' | Starbeard’s field guide';
        const header = document.createElement('header');
        header.className = 'character-profile-heading';
        header.append(textElement('p', character.role, 'character-eyebrow'));
        const title = textElement('h1', character.name);
        title.id = 'character-profile-title';
        title.tabIndex = -1;
        header.append(title, textElement('p', character.summary, 'character-profile-dek'));
        profile.append(header);
        const columns = document.createElement('div');
        columns.className = 'character-profile-columns';
        const prose = document.createElement('div');
        prose.className = 'character-prose';
        prose.append(paragraphSection('In the stories', character.established));
        const backstory = paragraphSection('Beyond the pages', character.backstory, 'character-backstory');
        backstory.insertBefore(textElement('p', 'Shared story world & studio lore', 'character-eyebrow'), backstory.firstChild);
        prose.append(backstory);
        const aside = document.createElement('aside');
        aside.className = 'character-profile-aside';
        const figure = document.createElement('figure');
        figure.append(characterImage(character, 'character-profile-image'));
        figure.append(textElement('figcaption', character.image ? 'A portrait from Starbeard’s library' : 'This character’s appearance is still open to imagination.'));
        aside.append(figure);
        aside.append(paragraphSection('Look closely', [character.appearance]));
        if (character.relationships.length) {
            const relationships = document.createElement('section');
            relationships.append(textElement('h2', 'Their circle'));
            const list = document.createElement('dl');
            for (const relationship of character.relationships) {
                const related = characters.find(function matchRelated(record) {
                    return record.name === relationship.name || record.aliases?.includes(relationship.name);
                });
                const term = document.createElement('dt');
                if (related) {
                    const link = textElement('a', relationship.name);
                    link.href = '#character/' + related.id;
                    term.append(link);
                } else term.textContent = relationship.name;
                list.append(term, textElement('dd', relationship.detail));
            }
            relationships.append(list);
            aside.append(relationships);
        }
        const storyLinks = document.createElement('section');
        storyLinks.className = 'character-story-links';
        storyLinks.append(textElement('h2', 'Follow their adventures'));
        const validStoryIds = (character.storyIds || []).filter(function isBook(id) { return Boolean(books[id]); });
        if (validStoryIds.length) {
            for (const storyId of validStoryIds) {
                const link = textElement('a', books[storyId].title + ' →');
                link.href = '#book/' + storyId;
                storyLinks.append(link);
            }
        } else {
            storyLinks.append(textElement('p', 'Ready to debut in upcoming Starbeard’s Library adventures.'));
        }
        prose.append(storyLinks);
        const references = document.createElement('details');
        references.className = 'character-references';
        references.append(textElement('summary', 'Story references & continuity'));
        const referenceList = document.createElement('ul');
        for (const source of (character.sources || [])) {
            const item = document.createElement('li');
            if (source.storyId && books[source.storyId]) {
                const link = textElement('a', books[source.storyId].title + ' — ' + source.location);
                link.href = '#book/' + source.storyId;
                item.append(link);
            } else {
                item.textContent = source.location;
            }
            referenceList.append(item);
        }
        references.append(referenceList);
        for (const note of (character.notes || [])) references.append(textElement('p', note));
        prose.append(references);
        columns.append(prose, aside);
        profile.append(columns);

        const studioSection = renderProductionStudio(character);
        if (studioSection) {
            profile.append(studioSection);
        }
    }

    function renderSelection() {
        directory.hidden = Boolean(selectedId);
        profile.hidden = !selectedId;
        if (selectedId) {
            renderProfile();
            scroller.scrollTop = 0;
            profile.querySelector('h1').focus({ preventScroll: true });
        } else {
            document.title = 'Meet the characters | Starbeard’s Library';
            renderCards();
            scroller.scrollTop = directoryScroll;
            document.querySelector('#character-directory-title').focus({ preventScroll: true });
        }
    }

    async function readCastFile(name) {
        const response = await fetch('./manuscripts/canon/' + name + '.json', { signal: controller.signal });
        if (!response.ok) throw new Error('Character source unavailable: ' + name + ' (' + response.status + ')');
        return response.json();
    }

    async function loadCharacters() {
        if (characters) return characters;
        if (loading) return loading;
        if (!view.hidden) {
            directory.hidden = false;
            profile.hidden = true;
            count.textContent = 'Opening the field guide…';
            retry.hidden = true;
        }
        loading = Promise.all(sources.map(readCastFile)).then(function storeCharacters(groups) {
            characters = groups.flat();
            if (typeof onCharactersLoaded === 'function') onCharactersLoaded(characters);
            if (!view.hidden) renderSelection();
            return characters;
        }).catch(function showCharacterLoadError(error) {
            if (error.name === 'AbortError') return;
            console.error(error);
            count.textContent = 'The field guide could not open. Your books are still available in the library.';
            retry.hidden = false;
        }).finally(function finishLoadingCharacters() {
            loading = null;
        });
        return loading;
    }

    function show(hash) {
        if (!directory.hidden && !view.hidden) directoryScroll = scroller.scrollTop;
        selectedId = hash.startsWith('#character/') ? hash.substring('#character/'.length) : '';
        view.hidden = false;
        document.body.classList.add('is-characters');
        if (characters) renderSelection();
        else loadCharacters();
    }

    function hide() {
        if (!view.hidden && !directory.hidden) directoryScroll = scroller.scrollTop;
        view.hidden = true;
        document.body.classList.remove('is-characters');
    }

    function getCharacters() {
        return characters || [];
    }

    function resetFilters(event) {
        event.preventDefault();
        search.value = '';
        storyFilter.value = '';
        renderCards();
    }

    function preventSearchNavigation(event) {
        event.preventDefault();
    }

    function stopCharacterLoad(event) {
        if (!event.persisted) controller.abort();
    }

    search.addEventListener('input', renderCards);
    storyFilter.addEventListener('change', renderCards);
    document.querySelector('#character-filters').addEventListener('reset', resetFilters);
    document.querySelector('#character-filters').addEventListener('submit', preventSearchNavigation);
    retry.addEventListener('click', loadCharacters);
    window.addEventListener('pagehide', stopCharacterLoad);
    return { show, hide, getCharacters, ensureLoaded: loadCharacters };
}
