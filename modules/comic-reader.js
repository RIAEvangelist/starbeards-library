import { initColorSchemeToggle } from './theme.js';

const STORAGE_KEY = 'starbeard-comic-progress.v1';
const ZOOM_LEVELS = [1, 1.35, 1.75, 2.25];
const DESKTOP_BREAKPOINT = 900;
const DECODED_CACHE_LIMIT = 48;
const TRANSITION_CLEANUP_MS = 280;

initColorSchemeToggle();

const state = {
    comics: [],
    filtered: [],
    activeComic: null,
    currentPage: 1, // 1-indexed
    layoutOverride: null, // null = auto, 'single' | 'double'
    zoomIndex: 0,
    tocTab: 'chapters',
    tocOpen: false,
    progressMap: loadProgress(),
    decodedCache: new Map(),
    renderToken: 0,
    transitionToken: 0,
    transitionTimer: null,
    lastRenderedKey: null,
    lastRenderedLayout: null,
    lastFocusedTrigger: null,
};

const els = {
    shelf: document.querySelector('#comics-shelf'),
    count: document.querySelector('#comics-count'),
    filters: document.querySelector('#comics-filters'),
    searchInput: document.querySelector('#comics-search'),
    seriesSelect: document.querySelector('#comics-series-filter'),
    heroTitle: document.querySelector('#comics-hero-title'),

    reader: document.querySelector('#comic-reader'),
    readerSeries: document.querySelector('#comic-reader-series'),
    readerTitle: document.querySelector('#comic-reader-title'),
    closeBtn: document.querySelector('#comic-close-btn'),
    tocBtn: document.querySelector('#comic-toc-btn'),
    tocDrawer: document.querySelector('#comic-toc-drawer'),
    tocCloseBtn: document.querySelector('#comic-toc-close'),
    tocBody: document.querySelector('#comic-toc-body'),
    tocTabs: document.querySelectorAll('[data-toc-tab]'),
    layoutBtn: document.querySelector('#comic-layout-btn'),
    layoutLabel: document.querySelector('#comic-layout-label'),
    zoomOutBtn: document.querySelector('#comic-zoom-out'),
    zoomResetBtn: document.querySelector('#comic-zoom-reset'),
    zoomInBtn: document.querySelector('#comic-zoom-in'),
    fullscreenBtn: document.querySelector('#comic-fullscreen-btn'),

    stage: document.querySelector('#comic-stage'),
    viewport: document.querySelector('#comic-book-viewport'),
    spread: document.querySelector('#comic-book-spread'),
    prevBtn: document.querySelector('#comic-prev-btn'),
    nextBtn: document.querySelector('#comic-next-btn'),

    pageReadout: document.querySelector('#comic-page-readout'),
    chapterBadge: document.querySelector('#comic-chapter-badge'),
    scrubber: document.querySelector('#comic-scrubber'),
    prevIssueBtn: document.querySelector('#comic-prev-issue-btn'),
    nextIssueBtn: document.querySelector('#comic-next-issue-btn'),
};

function loadProgress() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function saveProgress(slug, page) {
    state.progressMap[slug] = page;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progressMap));
    } catch {
        // Ignore private browsing quota errors.
    }
}

function getEffectiveLayout() {
    if (state.layoutOverride === 'single' || state.layoutOverride === 'double') {
        return state.layoutOverride;
    }
    return window.innerWidth >= DESKTOP_BREAKPOINT ? 'double' : 'single';
}

function getSpreadPages(comic, pageNum, layout) {
    const total = comic.pageCount;
    const clamped = Math.max(1, Math.min(total, pageNum));
    if (layout === 'single') {
        return [clamped];
    }
    // Cover (page 1) and even back cover are displayed centered solo like a real book.
    if (clamped === 1) {
        return [1];
    }
    if (total % 2 === 0 && clamped === total) {
        return [total];
    }
    const left = clamped % 2 === 0 ? clamped : clamped - 1;
    const right = left + 1;
    if (right <= total && !(total % 2 === 0 && right === total)) {
        return [left, right];
    }
    return [left];
}

function getNextPageTarget(comic, pageNum, layout) {
    const shown = getSpreadPages(comic, pageNum, layout);
    const lastShown = shown[shown.length - 1];
    return lastShown < comic.pageCount ? lastShown + 1 : null;
}

function getPrevPageTarget(comic, pageNum, layout) {
    const shown = getSpreadPages(comic, pageNum, layout);
    const firstShown = shown[0];
    if (firstShown <= 1) return null;
    if (layout === 'single') return firstShown - 1;
    const prev = firstShown - 1;
    if (prev <= 1) return 1;
    return prev % 2 === 0 ? prev : prev - 1;
}

function getCurrentChapter(comic, pageNum) {
    if (pageNum === 1) return { title: 'Front Cover', page: 1 };
    if (pageNum === comic.pageCount) return { title: 'Back Cover', page: comic.pageCount };
    const chapters = comic.chapters || [];
    let current = null;
    for (let i = 0; i < chapters.length; i += 1) {
        if (chapters[i].page <= pageNum) {
            current = chapters[i];
        } else {
            break;
        }
    }
    return current || { title: 'Title & Contents', page: pageNum };
}

function touchDecodedCache(url, promise) {
    if (state.decodedCache.has(url)) {
        state.decodedCache.delete(url);
    }
    state.decodedCache.set(url, promise);
    while (state.decodedCache.size > DECODED_CACHE_LIMIT) {
        const oldestKey = state.decodedCache.keys().next().value;
        state.decodedCache.delete(oldestKey);
    }
}

function waitForImageReady(img) {
    return new Promise((resolve) => {
        let settled = false;
        const done = async () => {
            if (settled) return;
            settled = true;
            try {
                if (img.naturalWidth > 0 && typeof img.decode === 'function') {
                    await img.decode();
                }
            } catch {
                // Ignore decode rejections on aborted/unsupported frames; naturalWidth check still protects.
            }
            resolve(img);
        };
        if (img.complete) {
            done();
            return;
        }
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
    });
}

function ensureImageDecoded(url) {
    if (!url) return Promise.resolve(null);
    if (state.decodedCache.has(url)) {
        const existing = state.decodedCache.get(url);
        touchDecodedCache(url, existing);
        return existing;
    }
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    const readyPromise = waitForImageReady(img);
    touchDecodedCache(url, readyPromise);
    return readyPromise;
}

function preloadPages(comic, shownPages) {
    const pages = comic.pages || [];
    if (!pages.length || !shownPages.length) return;
    const firstPage = shownPages[0];
    const lastPage = shownPages[shownPages.length - 1];
    // Preload +/- 2 spreads (up to 4 pages ahead and 4 pages behind) in priority order.
    const priorityOffsets = [1, 2, -1, -2, 3, 4, -3, -4];
    const queued = new Set();

    for (const offset of priorityOffsets) {
        const pageNum = offset > 0 ? lastPage + offset : firstPage + offset;
        const idx = pageNum - 1;
        if (idx >= 0 && idx < pages.length && !queued.has(idx)) {
            queued.add(idx);
            ensureImageDecoded(pages[idx]);
        }
    }
}

function syncUrlQuery(slug, page) {
    const url = new URL(window.location.href);
    if (slug) {
        url.searchParams.set('comic', slug);
        url.searchParams.set('page', String(page || 1));
    } else {
        url.searchParams.delete('comic');
        url.searchParams.delete('page');
    }
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
}

function renderShelf() {
    if (!els.shelf) return;
    const query = (els.searchInput?.value || '').trim().toLowerCase();
    const seriesFilter = els.seriesSelect?.value || '';

    state.filtered = state.comics.filter((comic) => {
        if (seriesFilter && comic.series !== seriesFilter) return false;
        if (!query) return true;
        const haystack = `${comic.title} ${comic.subtitle} ${comic.series} ${comic.description} ${comic.issueLabel}`.toLowerCase();
        return haystack.includes(query);
    });

    if (els.count) {
        const totalPages = state.filtered.reduce((acc, item) => acc + item.pageCount, 0);
        els.count.textContent = state.filtered.length === state.comics.length
            ? `Showing all ${state.filtered.length} comic books (${totalPages} illustrated pages)`
            : `Showing ${state.filtered.length} of ${state.comics.length} comic books`;
    }

    els.shelf.replaceChildren();
    if (state.filtered.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'character-count';
        empty.textContent = 'No comics matched that search. Reset filters to see all 10 issues.';
        els.shelf.append(empty);
        return;
    }

    const groups = new Map();
    for (const comic of state.filtered) {
        if (!groups.has(comic.series)) {
            groups.set(comic.series, []);
        }
        groups.get(comic.series).push(comic);
    }

    for (const [seriesName, items] of groups.entries()) {
        const section = document.createElement('section');
        section.className = 'comics-series-section';

        const header = document.createElement('div');
        header.className = 'comics-series-header';
        const h2 = document.createElement('h2');
        h2.textContent = seriesName;
        const count = document.createElement('p');
        count.className = 'comics-series-count';
        count.textContent = `${items.length} ${items.length === 1 ? 'comic' : 'comics'}`;
        header.append(h2, count);

        const grid = document.createElement('div');
        grid.className = 'comics-grid';

        for (const comic of items) {
            const card = document.createElement('article');
            card.className = 'comic-issue-card';

            const coverBtn = document.createElement('button');
            coverBtn.type = 'button';
            coverBtn.className = 'comic-issue-cover-btn';
            coverBtn.setAttribute('aria-label', `Read ${comic.title}`);

            const img = document.createElement('img');
            img.src = comic.coverThumb || comic.coverImage;
            img.alt = `${comic.title} cover`;
            img.loading = 'lazy';
            img.decoding = 'async';

            const pagesBadge = document.createElement('span');
            pagesBadge.className = 'comic-issue-pages-badge';
            pagesBadge.textContent = `${comic.pageCount} pages`;

            coverBtn.append(img, pagesBadge);

            const savedPage = state.progressMap[comic.slug];
            if (savedPage && savedPage > 1) {
                const progBadge = document.createElement('span');
                progBadge.className = 'comic-issue-progress-badge';
                progBadge.textContent = savedPage >= comic.pageCount
                    ? 'Finished'
                    : `Continue p. ${savedPage}`;
                coverBtn.append(progBadge);
            }

            const body = document.createElement('div');
            body.className = 'comic-issue-body';

            const label = document.createElement('p');
            label.className = 'comic-issue-label';
            label.textContent = comic.issueLabel;

            const title = document.createElement('h3');
            title.className = 'comic-issue-title';
            title.textContent = comic.title;

            const desc = document.createElement('p');
            desc.className = 'comic-issue-desc';
            desc.textContent = comic.description;

            const actions = document.createElement('div');
            actions.className = 'comic-issue-actions';

            const openBtn = document.createElement('button');
            openBtn.type = 'button';
            openBtn.className = 'comic-open-btn';
            openBtn.textContent = savedPage && savedPage > 1 && savedPage < comic.pageCount
                ? `Continue (Page ${savedPage}) →`
                : 'Open Page-Flip Reader →';

            const triggerOpen = (event) => {
                state.lastFocusedTrigger = event.currentTarget;
                const startPage = savedPage && savedPage >= 1 && savedPage <= comic.pageCount ? savedPage : 1;
                openComic(comic.slug, startPage);
            };
            const warmFirstSpread = () => {
                const startPage = savedPage && savedPage >= 1 && savedPage <= comic.pageCount ? savedPage : 1;
                const spread = getSpreadPages(comic, startPage, getEffectiveLayout());
                for (const p of spread) {
                    ensureImageDecoded(comic.pages[p - 1]);
                }
            };
            coverBtn.addEventListener('pointerenter', warmFirstSpread, { passive: true });
            openBtn.addEventListener('pointerenter', warmFirstSpread, { passive: true });
            coverBtn.addEventListener('click', triggerOpen);
            openBtn.addEventListener('click', triggerOpen);

            actions.append(openBtn);
            body.append(label, title, desc, actions);
            card.append(coverBtn, body);
            grid.append(card);
        }

        section.append(header, grid);
        els.shelf.append(section);
    }
}

function renderTocBody() {
    if (!els.tocBody || !state.activeComic) return;
    const comic = state.activeComic;
    const layout = getEffectiveLayout();
    const visiblePages = new Set(getSpreadPages(comic, state.currentPage, layout));
    els.tocBody.replaceChildren();

    if (state.tocTab === 'chapters') {
        const list = document.createElement('ul');
        list.className = 'comic-chapter-list';
        const chapters = comic.chapters && comic.chapters.length
            ? comic.chapters
            : [{ title: 'Cover', page: 1 }];
        const activeChap = getCurrentChapter(comic, state.currentPage);

        for (const ch of chapters) {
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'comic-chapter-item-btn';
            if (activeChap && activeChap.page === ch.page && activeChap.title === ch.title) {
                btn.classList.add('is-current');
            }
            const titleSpan = document.createElement('span');
            titleSpan.textContent = ch.title;
            const pageSpan = document.createElement('span');
            pageSpan.className = 'comic-chapter-page-num';
            pageSpan.textContent = `p. ${ch.page}`;
            btn.append(titleSpan, pageSpan);
            btn.addEventListener('click', () => {
                goToPage(ch.page, ch.page >= state.currentPage ? 'next' : 'prev');
                if (window.innerWidth < DESKTOP_BREAKPOINT) {
                    toggleToc(false);
                }
            });
            li.append(btn);
            list.append(li);
        }
        els.tocBody.append(list);
    } else {
        const grid = document.createElement('div');
        grid.className = 'comic-pages-grid';
        for (let p = 1; p <= comic.pageCount; p += 1) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'comic-page-pill';
            if (visiblePages.has(p)) {
                btn.classList.add('is-current');
            }
            btn.textContent = p === 1 ? 'Cover' : p === comic.pageCount ? 'Back' : String(p);
            btn.addEventListener('click', () => {
                goToPage(p, p >= state.currentPage ? 'next' : 'prev');
                if (window.innerWidth < DESKTOP_BREAKPOINT) {
                    toggleToc(false);
                }
            });
            grid.append(btn);
        }
        els.tocBody.append(grid);
    }
}

function applyZoom() {
    const zoom = ZOOM_LEVELS[state.zoomIndex] || 1;
    if (els.zoomResetBtn) {
        els.zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
    }
    if (els.zoomOutBtn) els.zoomOutBtn.disabled = state.zoomIndex === 0;
    if (els.zoomInBtn) els.zoomInBtn.disabled = state.zoomIndex === ZOOM_LEVELS.length - 1;

    if (els.stage && els.viewport) {
        const zoomed = zoom > 1;
        els.stage.classList.toggle('is-zoomed', zoomed);
        if (zoomed) {
            els.viewport.style.transform = `scale(${zoom})`;
            els.viewport.style.transformOrigin = 'top left';
        } else {
            els.viewport.style.transform = '';
            els.viewport.style.transformOrigin = 'center center';
            els.stage.scrollTo({ top: 0, left: 0 });
        }
    }
}

function prefersReducedMotion() {
    return typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clearTransitionTimer() {
    if (state.transitionTimer !== null) {
        window.clearTimeout(state.transitionTimer);
        state.transitionTimer = null;
    }
}

function resetViewportSpread() {
    clearTransitionTimer();
    state.transitionToken += 1;
    state.lastRenderedKey = null;
    state.lastRenderedLayout = null;
    if (!els.viewport) return;
    const empty = document.createElement('div');
    empty.className = 'comic-book-spread';
    empty.id = 'comic-book-spread';
    els.viewport.replaceChildren(empty);
    els.spread = empty;
}

function buildSpreadElement(comic, shown) {
    const isDouble = shown.length === 2;
    const spreadEl = document.createElement('div');
    spreadEl.className = 'comic-book-spread';
    if (isDouble) spreadEl.classList.add('is-double');

    const imgReadyPromises = [];

    shown.forEach((pageNum, idx) => {
        const slot = document.createElement('div');
        slot.className = 'comic-page-slot';
        if (isDouble) {
            slot.classList.add(idx === 0 ? 'comic-page-left' : 'comic-page-right');
        }
        const img = document.createElement('img');
        img.decoding = 'sync';
        if (comic.pageWidth && comic.pageHeight) {
            img.width = comic.pageWidth;
            img.height = comic.pageHeight;
        }
        img.alt = `${comic.title} — Page ${pageNum} of ${comic.pageCount}`;
        const url = comic.pages[pageNum - 1];
        const readyPromise = waitForImageReady(img);
        img.src = url;
        imgReadyPromises.push(readyPromise);
        slot.append(img);

        // Clicking left page/half goes prev, right page/half goes next (when not zoomed)
        slot.addEventListener('click', (event) => {
            if (ZOOM_LEVELS[state.zoomIndex] > 1) return;
            if (isDouble) {
                if (idx === 0) goPrev();
                else goNext();
            } else {
                const rect = slot.getBoundingClientRect();
                const relX = event.clientX - rect.left;
                if (relX < rect.width * 0.35) goPrev();
                else goNext();
            }
        });

        spreadEl.append(slot);
    });

    return { spreadEl, imgReadyPromises };
}

function commitSpreadTransition(newSpreadEl, newSlotCount, flipDirection) {
    if (!els.viewport) return;

    clearTransitionTimer();
    const myTransitionToken = ++state.transitionToken;
    const reduceMotion = prefersReducedMotion();

    const existingCurrent = els.viewport.querySelector('.comic-book-spread.is-current');
    const existingOutgoing = els.viewport.querySelector('.comic-book-spread.is-outgoing');
    const hasSettledCurrent = Boolean(
        existingCurrent
        && existingCurrent.childElementCount > 0
        && !existingCurrent.classList.contains('is-entering')
    );

    if (reduceMotion) {
        newSpreadEl.id = 'comic-book-spread';
        newSpreadEl.classList.add('is-current');
        els.viewport.replaceChildren(newSpreadEl);
        els.spread = newSpreadEl;
        return;
    }

    let outgoingEl = null;
    if (hasSettledCurrent) {
        // Keep the settled visible spread underneath while the decoded incoming spread transitions on top.
        if (existingOutgoing) existingOutgoing.remove();
        outgoingEl = existingCurrent;
        outgoingEl.removeAttribute('id');
        outgoingEl.classList.remove('is-current', 'is-entering', 'is-crossfade-enter', 'flip-next', 'flip-prev', 'flip-fade');
        outgoingEl.classList.add('is-outgoing');
    } else if (existingOutgoing && existingOutgoing.childElementCount > 0) {
        // Rapid mid-transition flip: keep the already-opaque outgoing base underneath and replace only the unfinished incoming layer.
        if (existingCurrent) existingCurrent.remove();
        outgoingEl = existingOutgoing;
        outgoingEl.classList.remove('is-exiting-solid', 'is-exiting-fade');
    } else if (existingCurrent && existingCurrent.childElementCount > 0) {
        // Edge case: initial entrance interrupted before settling.
        outgoingEl = existingCurrent;
        outgoingEl.removeAttribute('id');
        outgoingEl.classList.remove('is-current', 'is-entering', 'is-crossfade-enter', 'flip-next', 'flip-prev', 'flip-fade');
        outgoingEl.classList.add('is-outgoing');
    } else {
        // Empty initial placeholder (#comic-book-spread): remove it cleanly before revealing first decoded spread.
        els.viewport.replaceChildren();
    }

    const isShrinkingSpread = Boolean(
        outgoingEl && outgoingEl.querySelectorAll('.comic-page-slot').length > newSlotCount
    );

    if (outgoingEl) {
        outgoingEl.classList.add(isShrinkingSpread ? 'is-exiting-fade' : 'is-exiting-solid');
    }

    newSpreadEl.id = 'comic-book-spread';
    newSpreadEl.classList.add('is-current', 'is-entering');
    if (isShrinkingSpread) {
        newSpreadEl.classList.add('is-crossfade-enter');
    }
    if (flipDirection === 'next') {
        newSpreadEl.classList.add('flip-next');
    } else if (flipDirection === 'prev') {
        newSpreadEl.classList.add('flip-prev');
    } else {
        newSpreadEl.classList.add('flip-fade');
    }

    els.viewport.append(newSpreadEl);
    els.spread = newSpreadEl;

    let incomingDone = false;
    let outgoingDone = !isShrinkingSpread;

    const finalize = () => {
        if (state.transitionToken !== myTransitionToken) return;
        clearTransitionTimer();
        newSpreadEl.classList.remove('is-entering', 'is-crossfade-enter', 'flip-next', 'flip-prev', 'flip-fade');
        for (const oldEl of els.viewport.querySelectorAll('.comic-book-spread.is-outgoing')) {
            oldEl.remove();
        }
    };

    const tryFinalize = () => {
        if (incomingDone && outgoingDone) {
            finalize();
        }
    };

    newSpreadEl.addEventListener('animationend', (event) => {
        if (event.target === newSpreadEl) {
            incomingDone = true;
            tryFinalize();
        }
    }, { once: true });

    if (isShrinkingSpread && outgoingEl) {
        outgoingEl.addEventListener('animationend', (event) => {
            if (event.target === outgoingEl) {
                outgoingDone = true;
                tryFinalize();
            }
        }, { once: true });
    }

    state.transitionTimer = window.setTimeout(finalize, TRANSITION_CLEANUP_MS);
}

function updateReaderChrome(comic, shown, layout) {
    if (els.layoutLabel) {
        els.layoutLabel.textContent = layout === 'double' ? '2-Page Spread' : '1-Page View';
    }

    const prevTarget = getPrevPageTarget(comic, state.currentPage, layout);
    const nextTarget = getNextPageTarget(comic, state.currentPage, layout);
    if (els.prevBtn) els.prevBtn.disabled = prevTarget === null;
    if (els.nextBtn) els.nextBtn.disabled = nextTarget === null;

    if (els.pageReadout) {
        els.pageReadout.textContent = shown.length === 2
            ? `Pages ${shown[0]}–${shown[1]} of ${comic.pageCount}`
            : `Page ${shown[0]} of ${comic.pageCount}`;
    }

    const chap = getCurrentChapter(comic, shown[0]);
    if (els.chapterBadge) {
        els.chapterBadge.textContent = chap ? chap.title : '';
    }

    if (els.scrubber) {
        els.scrubber.max = String(comic.pageCount);
        els.scrubber.value = String(shown[0]);
    }

    const idxInAll = state.comics.findIndex((c) => c.slug === comic.slug);
    if (els.prevIssueBtn) {
        els.prevIssueBtn.disabled = idxInAll <= 0;
    }
    if (els.nextIssueBtn) {
        els.nextIssueBtn.disabled = idxInAll < 0 || idxInAll >= state.comics.length - 1;
    }

    saveProgress(comic.slug, shown[0]);
    syncUrlQuery(comic.slug, shown[0]);
    preloadPages(comic, shown);
    if (state.tocOpen) {
        renderTocBody();
    }
}

async function renderSpread(flipDirection = null) {
    const comic = state.activeComic;
    if (!comic || !els.viewport) return;

    const layout = getEffectiveLayout();
    const shown = getSpreadPages(comic, state.currentPage, layout);
    const renderKey = `${comic.slug}:${shown.join(',')}:${layout}`;

    updateReaderChrome(comic, shown, layout);

    if (
        renderKey === state.lastRenderedKey
        && els.spread
        && els.spread.childElementCount > 0
    ) {
        return;
    }

    const token = ++state.renderToken;
    const { spreadEl, imgReadyPromises } = buildSpreadElement(comic, shown);

    // Ensure both cache warm-up and actual DOM <img> elements finish loading + decode() before revealing.
    await Promise.all([
        ...shown.map((pageNum) => ensureImageDecoded(comic.pages[pageNum - 1])),
        ...imgReadyPromises,
    ]);

    if (token !== state.renderToken || state.activeComic !== comic) {
        return;
    }

    state.lastRenderedKey = renderKey;
    state.lastRenderedLayout = layout;
    commitSpreadTransition(spreadEl, shown.length, flipDirection);
}

function goToPage(pageNum, direction = null) {
    if (!state.activeComic) return;
    const clamped = Math.max(1, Math.min(state.activeComic.pageCount, pageNum));
    state.currentPage = clamped;
    if (els.stage) els.stage.scrollTo({ top: 0, left: 0 });
    renderSpread(direction);
}

function goNext() {
    if (!state.activeComic) return;
    const target = getNextPageTarget(state.activeComic, state.currentPage, getEffectiveLayout());
    if (target !== null) {
        goToPage(target, 'next');
    }
}

function goPrev() {
    if (!state.activeComic) return;
    const target = getPrevPageTarget(state.activeComic, state.currentPage, getEffectiveLayout());
    if (target !== null) {
        goToPage(target, 'prev');
    }
}

function openComic(slug, startPage = 1) {
    const comic = state.comics.find((c) => c.slug === slug);
    if (!comic || !els.reader) return;

    state.activeComic = comic;
    state.currentPage = Math.max(1, Math.min(comic.pageCount, startPage));
    state.zoomIndex = 0;

    if (els.readerSeries) els.readerSeries.textContent = `${comic.series} · ${comic.issueLabel}`;
    if (els.readerTitle) els.readerTitle.textContent = comic.title;

    els.reader.hidden = false;
    document.body.classList.add('is-comic-reading');
    applyZoom();
    renderSpread('fade');
    els.stage?.focus({ preventScroll: true });
}

function closeReader() {
    if (!els.reader || els.reader.hidden) return;
    if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
    }
    state.renderToken += 1;
    resetViewportSpread();
    toggleToc(false);
    state.activeComic = null;
    els.reader.hidden = true;
    document.body.classList.remove('is-comic-reading');
    syncUrlQuery(null, null);
    renderShelf();
    if (state.lastFocusedTrigger && typeof state.lastFocusedTrigger.focus === 'function') {
        state.lastFocusedTrigger.focus();
    }
}

function toggleToc(forceState = null) {
    state.tocOpen = forceState === null ? !state.tocOpen : Boolean(forceState);
    if (els.tocDrawer) els.tocDrawer.hidden = !state.tocOpen;
    if (els.tocBtn) els.tocBtn.setAttribute('aria-expanded', String(state.tocOpen));
    if (state.tocOpen) {
        renderTocBody();
    }
}

function toggleFullscreen() {
    if (!els.reader) return;
    if (!document.fullscreenElement) {
        els.reader.requestFullscreen?.().catch(() => {});
    } else {
        document.exitFullscreen?.().catch(() => {});
    }
}

function setupInteractions() {
    els.searchInput?.addEventListener('input', renderShelf);
    els.seriesSelect?.addEventListener('change', renderShelf);
    els.filters?.addEventListener('reset', () => {
        window.requestAnimationFrame(renderShelf);
    });

    els.closeBtn?.addEventListener('click', closeReader);
    els.prevBtn?.addEventListener('click', goPrev);
    els.nextBtn?.addEventListener('click', goNext);

    els.layoutBtn?.addEventListener('click', () => {
        const current = getEffectiveLayout();
        state.layoutOverride = current === 'double' ? 'single' : 'double';
        renderSpread('fade');
    });

    els.zoomInBtn?.addEventListener('click', () => {
        if (state.zoomIndex < ZOOM_LEVELS.length - 1) {
            state.zoomIndex += 1;
            applyZoom();
        }
    });

    els.zoomOutBtn?.addEventListener('click', () => {
        if (state.zoomIndex > 0) {
            state.zoomIndex -= 1;
            applyZoom();
        }
    });

    els.zoomResetBtn?.addEventListener('click', () => {
        state.zoomIndex = 0;
        applyZoom();
    });

    els.stage?.addEventListener('dblclick', () => {
        state.zoomIndex = state.zoomIndex === 0 ? 2 : 0;
        applyZoom();
    });

    els.fullscreenBtn?.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', () => {
        const isFs = Boolean(document.fullscreenElement);
        els.fullscreenBtn?.setAttribute('aria-pressed', String(isFs));
    });

    els.tocBtn?.addEventListener('click', () => toggleToc());
    els.tocCloseBtn?.addEventListener('click', () => toggleToc(false));
    els.tocTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            state.tocTab = tab.dataset.tocTab || 'chapters';
            els.tocTabs.forEach((t) => {
                const active = t === tab;
                t.classList.toggle('is-active', active);
                t.setAttribute('aria-selected', String(active));
            });
            renderTocBody();
        });
    });

    els.scrubber?.addEventListener('input', (event) => {
        const val = Number.parseInt(event.target.value, 10);
        if (Number.isFinite(val)) {
            const dir = val > state.currentPage ? 'next' : val < state.currentPage ? 'prev' : null;
            goToPage(val, dir);
        }
    });

    els.prevIssueBtn?.addEventListener('click', () => {
        if (!state.activeComic) return;
        const idx = state.comics.findIndex((c) => c.slug === state.activeComic.slug);
        if (idx > 0) openComic(state.comics[idx - 1].slug, 1);
    });

    els.nextIssueBtn?.addEventListener('click', () => {
        if (!state.activeComic) return;
        const idx = state.comics.findIndex((c) => c.slug === state.activeComic.slug);
        if (idx >= 0 && idx < state.comics.length - 1) {
            openComic(state.comics[idx + 1].slug, 1);
        }
    });

    // Touch swipe for mobile page turns (when unzoomed)
    let touchActive = false;
    let touchStartX = 0;
    let touchStartY = 0;
    els.stage?.addEventListener('touchstart', (event) => {
        if (event.touches.length === 1) {
            touchActive = true;
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
        } else {
            touchActive = false;
        }
    }, { passive: true });

    els.stage?.addEventListener('touchcancel', () => {
        touchActive = false;
    }, { passive: true });

    els.stage?.addEventListener('touchend', (event) => {
        if (!touchActive || ZOOM_LEVELS[state.zoomIndex] > 1 || event.changedTouches.length !== 1) {
            touchActive = false;
            return;
        }
        touchActive = false;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0) goNext();
            else goPrev();
        }
    }, { passive: true });

    // Drag-to-pan when zoomed in
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let scrollStartX = 0;
    let scrollStartY = 0;
    els.stage?.addEventListener('mousedown', (event) => {
        if (ZOOM_LEVELS[state.zoomIndex] <= 1 || event.button !== 0) return;
        dragging = true;
        dragStartX = event.clientX;
        dragStartY = event.clientY;
        scrollStartX = els.stage.scrollLeft;
        scrollStartY = els.stage.scrollTop;
        els.stage.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (event) => {
        if (!dragging || !els.stage) return;
        els.stage.scrollLeft = scrollStartX - (event.clientX - dragStartX);
        els.stage.scrollTop = scrollStartY - (event.clientY - dragStartY);
    });

    window.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        els.stage?.classList.remove('is-dragging');
    });

    window.addEventListener('resize', () => {
        if (state.activeComic && state.layoutOverride === null) {
            const nextLayout = getEffectiveLayout();
            if (nextLayout !== state.lastRenderedLayout) {
                renderSpread('fade');
            }
        }
    });

    document.addEventListener('keydown', (event) => {
        if (!state.activeComic) return;
        if (event.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName) && event.target !== els.scrubber) {
            return;
        }
        switch (event.key) {
            case 'ArrowRight':
            case 'ArrowDown':
            case 'PageDown':
            case ' ':
                event.preventDefault();
                goNext();
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
            case 'PageUp':
                event.preventDefault();
                goPrev();
                break;
            case 'Home':
                event.preventDefault();
                goToPage(1, 'prev');
                break;
            case 'End':
                event.preventDefault();
                goToPage(state.activeComic.pageCount, 'next');
                break;
            case 'f':
            case 'F':
                event.preventDefault();
                toggleFullscreen();
                break;
            case 'm':
            case 'M':
            case 's':
            case 'S':
                event.preventDefault();
                state.layoutOverride = getEffectiveLayout() === 'double' ? 'single' : 'double';
                renderSpread('fade');
                break;
            case 't':
            case 'T':
                event.preventDefault();
                toggleToc();
                break;
            case '+':
            case '=':
                event.preventDefault();
                if (state.zoomIndex < ZOOM_LEVELS.length - 1) {
                    state.zoomIndex += 1;
                    applyZoom();
                }
                break;
            case '-':
            case '_':
                event.preventDefault();
                if (state.zoomIndex > 0) {
                    state.zoomIndex -= 1;
                    applyZoom();
                }
                break;
            case '0':
                event.preventDefault();
                state.zoomIndex = 0;
                applyZoom();
                break;
            case 'Escape':
                event.preventDefault();
                if (state.tocOpen) {
                    toggleToc(false);
                } else if (state.zoomIndex > 0) {
                    state.zoomIndex = 0;
                    applyZoom();
                } else if (document.fullscreenElement) {
                    document.exitFullscreen?.().catch(() => {});
                } else {
                    closeReader();
                }
                break;
            default:
                break;
        }
    });
}

async function init() {
    setupInteractions();
    try {
        const res = await fetch('./assets/comics/catalog.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        state.comics = Array.isArray(data.comics) ? data.comics : [];
        renderShelf();

        const params = new URLSearchParams(window.location.search);
        const requestedSlug = params.get('comic');
        const requestedPage = Number.parseInt(params.get('page') || '1', 10);
        if (requestedSlug && state.comics.some((c) => c.slug === requestedSlug)) {
            openComic(requestedSlug, Number.isFinite(requestedPage) ? requestedPage : 1);
        }
    } catch (error) {
        if (els.count) {
            els.count.textContent = `Could not load the comic shelf (${error.message}).`;
        }
    }
}

init();
