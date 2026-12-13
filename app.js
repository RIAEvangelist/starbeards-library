import arcaneThemeReady from 'arcane-os/modules/ThemeBootstrap.js';
import { initColorSchemeToggle } from './modules/theme.js';
import {
    createJuJuSpeech
} from './speech-consumer.mjs';

'use strict';

document.querySelector('#javascript-required-message')?.remove();
await arcaneThemeReady;

const BOOKS = {
    planets: {
        title: 'The Three Little Planets',
        templateId: 'book-planets-template'
    },
    doughnut: {
        title: 'Starbeard and the Doughnut Planet Map',
        templateId: 'book-doughnut-template'
    },
    moonlit: {
        title: 'The Song of the Moonlit Blossom Planet',
        templateId: 'book-moonlit-template'
    },
    sockCaper: {
        title: 'The Great Galactic Sock Caper',
        templateId: 'book-sock-caper-template'
    },
    pluto: {
        title: 'The Treasure of Pluto and the Luminous Labyrinth',
        templateId: 'book-pluto-template'
    },
    starwater: {
        title: 'Starbeard and the Starwater',
        templateId: 'book-starwater-template'
    },
    whenStarAppeared: {
        title: 'When Star First Appeared',
        templateId: 'book-when-star-appeared-template'
    },
    admiralPigeonOne: {
        title: 'The Little Pigeon in the Great Stone Wall',
        templateId: 'book-admiral-pigeon-1-template'
    },
    admiralPigeonTwo: {
        title: 'The Pigeon Beyond the Sky',
        templateId: 'book-admiral-pigeon-2-template'
    },
    admiralPigeonThree: {
        title: 'Admiral of the Pigeon\'s Poop Deck',
        templateId: 'book-admiral-pigeon-3-template'
    },
    prismGalaxy: {
        title: 'The Runaway Cup',
        templateId: 'book-prism-galaxy-template'
    },
    voyageToYoseMight: {
        title: 'Captain Black Beard and the Voyage to Yose Might',
        templateId: 'book-voyage-to-yose-might-template'
    },
    rabbitWar2025: {
        title: 'The Rabbit War of 2025',
        templateId: 'book-rabbit-war-2025-template'
    },
    blackbeardGoldenWhale: {
        title: 'Capt. Blackbeard: Voyage to Yose Might (Comic Issue One)',
        templateId: 'book-blackbeard-golden-whale-template'
    },
    starbeardPirateTreasure: {
        title: 'Starbeard’s Buried Pirate Treasure',
        templateId: 'book-starbeard-pirate-treasure-template'
    },
    bodhiMandaCosmos: {
        title: 'Starlight, Hail & Rainbows at Bodhi Manda Zen Center',
        templateId: 'book-bodhi-manda-cosmos-template'
    },
    washingtonTrainsForJuliet: {
        title: 'Voices for Juliet & Otto’s Great Washington Train Adventure',
        templateId: 'book-washington-trains-for-juliet-template'
    },
    ottoCosmicMudra: {
        title: 'Otto and the Cosmic Mudra',
        templateId: 'book-otto-cosmic-mudra-template'
    },
    herbieJoinsTheCrew: {
        title: 'The Day Herbie Joined the Crew',
        templateId: 'book-herbie-joins-the-crew-template'
    },
    southwestPeaceSign: {
        title: 'Southwest Wonders: Alien Jerky, Desert Blimps & The Stone Peace Sign',
        templateId: 'book-southwest-peace-sign-template'
    },
    redwoodSteamAndWhales: {
        title: 'Redwood Steam Trains, Rail Bikes & The Singing Whales',
        templateId: 'book-redwood-steam-and-whales-template'
    },
    greatEastCoastVoyage: {
        title: 'The Great East Coast Voyage: Mountain Cabins, Maple Valleys & Big-Apple Wonders',
        templateId: 'book-great-east-coast-voyage-template'
    },
    galvestonThirtyEscalators: {
        title: 'Galveston Island: Rainforest Thunder & Thirty Escalator Rides',
        templateId: 'book-galveston-thirty-escalators-template'
    },
    whiteDragonsAndLabyrinth: {
        title: 'The White Dragons of the Blossom Temple & The River Stone Labyrinth',
        templateId: 'book-white-dragons-labyrinth-template'
    },
    goslingsSleptBesideUs: {
        title: 'The Day the Goslings Slept Beside Us',
        templateId: 'book-goslings-slept-beside-us-template',
        musicSrc: './assets/the-day-the-goslings-slept-beside-us/the-day-the-goslings-slept-beside-us.mp3',
        musicTitle: 'The Day the Goslings Slept Beside Us',
        musicVolume: 0.45
    },
    julietSavesTheSeagull: {
        title: 'Juliet Saves the Seagull & The Harbor Master’s Helicopter Umbrellas',
        templateId: 'book-juliet-saves-seagull-template'
    },
    bluebirdFarmFairyGarden: {
        title: 'Bluebird Farm, Tinkerbell & The Secret Fairy Garden',
        templateId: 'book-bluebird-farm-template'
    },
    unicornCrystalSlide: {
        title: 'The Unicorn Crystal Garden & The Lightning-Hair Slide',
        templateId: 'book-unicorn-crystal-slide-template'
    },
    littleMycologistStarWalk: {
        title: 'The Little Mycologist, The Ocean Vortex & The Star Walk',
        templateId: 'book-little-mycologist-star-walk-template'
    }
};

const pageBody = document.body;
initColorSchemeToggle();
const libraryView = document.querySelector('#library-view');
const readerView = document.querySelector('#reader-view');
const storyTrack = document.querySelector('#story-track');
const previousButton = document.querySelector('#previous-button');
const nextButton = document.querySelector('#next-button');
const libraryButton = document.querySelector('#library-button');
const readerBrandButton = document.querySelector('#reader-brand-button');
const readButton = document.querySelector('#read-button');
const readButtonLabel = document.querySelector('#read-button-label');
const musicButton = document.querySelector('#music-button');
const musicButtonIcon = document.querySelector('#music-button-icon');
const musicButtonLabel = document.querySelector('#music-button-label');
const musicStatus = document.querySelector('#music-status');
const backgroundMusic = document.querySelector('#background-music');
const libraryMusicSlot = document.querySelector('#library-music-slot');
const readerMusicSlot = document.querySelector('#reader-music-slot');
const voiceControl = document.querySelector('#voice-control');
const voiceSelect = document.querySelector('#voice-select');
const narrationStatus = document.querySelector('#narration-status');
const chapterLabel = document.querySelector('#chapter-label');
const statusText = document.querySelector('#page-status-text');
const progressDots = document.querySelector('#progress-dots');
const openBookButtons = document.querySelectorAll('[data-open-book]');
const readerBar = document.querySelector('.reader-bar');
const readerControls = document.querySelector('.reader-controls');

const COPY_MOVE_STEP = 16;
const COPY_MOVE_LARGE_STEP = 48;
const COPY_EDGE_GAP = 12;
const COPY_CONTROL_GAP = 8;

const BACKGROUND_MUSIC_VOLUME = 0.005;
const DEFAULT_BACKGROUND_MUSIC_SRC = backgroundMusic.getAttribute('src')
    || './assets/the-little-library-between-stars.mp3';
const VOICE_STORAGE_KEY = 'juju-grand-adventures.web-speech-voice';
const PASSAGE_BREAK_PAUSE_MS = 200;

let pages = [];
let currentBookId = '';
let currentPageIndex = 0;
let activeMusicSrc = DEFAULT_BACKGROUND_MUSIC_SRC;
let activeMusicTitle = '';
let scrollFrame = 0;
let narrationActive = false;
let narrationReady = false;
let narrationRevision = 0;
let preferredVoice = null;
let jujuSpeech = null;
let lastOpenButton = null;
let activeCopyDrag = null;
let activePageSwipe = null;
let suppressNextTrackClick = false;
let wheelTurnCooldownUntil = 0;

function moveMusicButton(targetSlot) {
    if (musicButton.parentElement !== targetSlot) {
        targetSlot.append(musicButton);
    }
}

function applyBookMusicTrack(book) {
    const targetSrc = book?.musicSrc || DEFAULT_BACKGROUND_MUSIC_SRC;
    const targetVolume = typeof book?.musicVolume === 'number'
        ? book.musicVolume
        : BACKGROUND_MUSIC_VOLUME;
    const targetTitle = book?.musicTitle || '';
    const wasPlaying = !backgroundMusic.paused;

    activeMusicTitle = targetTitle;
    backgroundMusic.volume = targetVolume;

    if (activeMusicSrc !== targetSrc) {
        backgroundMusic.pause();
        backgroundMusic.src = targetSrc;
        backgroundMusic.currentTime = 0;
        backgroundMusic.load();
        activeMusicSrc = targetSrc;

        if (wasPlaying) {
            backgroundMusic.play().catch(function handleTrackSwapError(error) {
                handleBackgroundMusicError();
                reportApplicationError(error);
            });
        }
    }

    updateMusicButton();
}

function updateMusicButton() {
    const isPlaying = !backgroundMusic.paused;
    const isBookSong = Boolean(activeMusicTitle);

    musicButton.setAttribute(
        'aria-label',
        isBookSong
            ? (isPlaying ? 'Pause song: ' : 'Play song: ') + activeMusicTitle
            : (isPlaying ? 'Pause background music' : 'Play background music')
    );
    musicButton.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    musicButtonLabel.textContent = isBookSong
        ? (isPlaying ? 'Pause song' : 'Play song')
        : (isPlaying ? 'Pause music' : 'Play music');
    musicButtonIcon.textContent = isPlaying ? '❚❚' : '♪';
}

function handleBackgroundMusicPlay() {
    musicButton.setAttribute('aria-busy', 'false');
    updateMusicButton();
    musicStatus.textContent = activeMusicTitle
        ? 'Now playing: ' + activeMusicTitle + '.'
        : 'Background music is playing softly.';
}

function handleBackgroundMusicPause() {
    musicButton.setAttribute('aria-busy', 'false');
    updateMusicButton();
    musicStatus.textContent = activeMusicTitle
        ? activeMusicTitle + ' is paused.'
        : 'Background music is paused.';
}

function handleBackgroundMusicError() {
    musicButton.setAttribute('aria-busy', 'false');
    updateMusicButton();
    musicStatus.textContent = activeMusicTitle
        ? 'The book song could not start. Please try again.'
        : 'Background music could not start. Please try again.';
}

async function handleMusicButtonClick() {
    if (!backgroundMusic.paused) {
        backgroundMusic.pause();
        return;
    }

    musicButton.setAttribute('aria-busy', 'true');
    musicStatus.textContent = activeMusicTitle
        ? 'Starting ' + activeMusicTitle + '.'
        : 'Starting background music.';

    try {
        await backgroundMusic.play();
    } catch (error) {
        handleBackgroundMusicError();
        reportApplicationError(error);
    }
}

function createProgressDots() {
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < pages.length; index += 1) {
        const dot = document.createElement('button');
        const pageLabel = pages[index].dataset.pageLabel || 'Page ' + (index + 1);

        dot.className = index === 0
            ? 'progress-dot is-current'
            : 'progress-dot';
        dot.type = 'button';
        dot.dataset.pageIndex = String(index);
        dot.setAttribute('aria-label', 'Go to ' + pageLabel);
        dot.setAttribute('aria-current', index === 0 ? 'page' : 'false');
        fragment.append(dot);
    }

    progressDots.replaceChildren(fragment);
}

function getCopyOffset(copy, axis) {
    const rawValue = axis === 'x'
        ? copy.dataset.copyX
        : copy.dataset.copyY;
    const value = Number.parseFloat(rawValue || '0');

    return Number.isFinite(value) ? value : 0;
}

function updateCopyPosition(copy, x, y) {
    const hasMoved = Math.abs(x) > 0.5 || Math.abs(y) > 0.5;
    const resetButton = copy.querySelector('.copy-reset-button');

    copy.dataset.copyX = String(x);
    copy.dataset.copyY = String(y);
    copy.style.setProperty('--copy-drag-x', x + 'px');
    copy.style.setProperty('--copy-drag-y', y + 'px');
    copy.classList.toggle('is-moved', hasMoved);

    if (resetButton) {
        resetButton.hidden = !hasMoved;
    }
}

function resetCopyPosition(copy) {
    updateCopyPosition(copy, 0, 0);
}

function clampValue(value, minimum, maximum) {
    if (minimum > maximum) {
        return 0;
    }

    return Math.max(minimum, Math.min(value, maximum));
}

function getCopyMovementBounds(copy) {
    const page = copy.closest('.story-page');
    const pageBounds = page.getBoundingClientRect();
    const copyBounds = copy.getBoundingClientRect();
    const topBoundary = pageBounds.top
        + readerBar.getBoundingClientRect().height
        + COPY_CONTROL_GAP;
    const bottomBoundary = pageBounds.bottom
        - readerControls.getBoundingClientRect().height
        - COPY_CONTROL_GAP;

    return {
        minimumX: pageBounds.left + COPY_EDGE_GAP - copyBounds.left,
        maximumX: pageBounds.right - COPY_EDGE_GAP - copyBounds.right,
        minimumY: topBoundary - copyBounds.top,
        maximumY: bottomBoundary - copyBounds.bottom
    };
}

function moveCopyBy(copy, deltaX, deltaY) {
    const bounds = getCopyMovementBounds(copy);
    const safeDeltaX = clampValue(
        deltaX,
        bounds.minimumX,
        bounds.maximumX
    );
    const safeDeltaY = clampValue(
        deltaY,
        bounds.minimumY,
        bounds.maximumY
    );
    const nextX = getCopyOffset(copy, 'x') + safeDeltaX;
    const nextY = getCopyOffset(copy, 'y') + safeDeltaY;

    updateCopyPosition(copy, nextX, nextY);
}

function handleCopyDragStart(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
    }

    if (activeCopyDrag) {
        return;
    }

    const handle = event.currentTarget;
    const copy = handle.closest('.page-copy');

    activeCopyDrag = {
        pointerId: event.pointerId,
        handle,
        copy,
        originClientX: event.clientX,
        originClientY: event.clientY,
        originCopyX: getCopyOffset(copy, 'x'),
        originCopyY: getCopyOffset(copy, 'y'),
        bounds: getCopyMovementBounds(copy)
    };

    if (typeof handle.setPointerCapture === 'function') {
        handle.setPointerCapture(event.pointerId);
    }

    copy.classList.add('is-dragging');
    pageBody.classList.add('is-moving-copy');
    event.preventDefault();
    event.stopPropagation();
}

function clearCopyDragState() {
    if (!activeCopyDrag) {
        return null;
    }

    const completedDrag = activeCopyDrag;

    completedDrag.copy.classList.remove('is-dragging');
    pageBody.classList.remove('is-moving-copy');
    activeCopyDrag = null;

    return completedDrag;
}

function handleCopyDragMove(event) {
    if (!activeCopyDrag || event.pointerId !== activeCopyDrag.pointerId) {
        return;
    }

    const deltaX = clampValue(
        event.clientX - activeCopyDrag.originClientX,
        activeCopyDrag.bounds.minimumX,
        activeCopyDrag.bounds.maximumX
    );
    const deltaY = clampValue(
        event.clientY - activeCopyDrag.originClientY,
        activeCopyDrag.bounds.minimumY,
        activeCopyDrag.bounds.maximumY
    );

    updateCopyPosition(
        activeCopyDrag.copy,
        activeCopyDrag.originCopyX + deltaX,
        activeCopyDrag.originCopyY + deltaY
    );
    event.preventDefault();
    event.stopPropagation();
}

function finishCopyDrag(event) {
    if (!activeCopyDrag || event.pointerId !== activeCopyDrag.pointerId) {
        return;
    }

    const completedDrag = clearCopyDragState();
    const handle = completedDrag.handle;

    if (
        typeof handle.hasPointerCapture === 'function'
        && handle.hasPointerCapture(event.pointerId)
    ) {
        handle.releasePointerCapture(event.pointerId);
    }

    event.preventDefault();
    event.stopPropagation();
}

function handleCopyCaptureLost(event) {
    if (!activeCopyDrag || event.pointerId !== activeCopyDrag.pointerId) {
        return;
    }

    clearCopyDragState();
}

function cancelCopyDrag() {
    const completedDrag = clearCopyDragState();

    if (!completedDrag) {
        return;
    }

    if (
        typeof completedDrag.handle.hasPointerCapture === 'function'
        && completedDrag.handle.hasPointerCapture(completedDrag.pointerId)
    ) {
        completedDrag.handle.releasePointerCapture(completedDrag.pointerId);
    }
}

function handleCopyMoveKeydown(event) {
    const copy = event.currentTarget.closest('.page-copy');
    const movementStep = event.shiftKey
        ? COPY_MOVE_LARGE_STEP
        : COPY_MOVE_STEP;
    let deltaX = 0;
    let deltaY = 0;

    if (event.key === 'Home') {
        resetCopyPosition(copy);
        event.preventDefault();
        event.stopPropagation();
        return;
    }

    if (event.key === 'ArrowLeft') {
        deltaX = -movementStep;
    } else if (event.key === 'ArrowRight') {
        deltaX = movementStep;
    } else if (event.key === 'ArrowUp') {
        deltaY = -movementStep;
    } else if (event.key === 'ArrowDown') {
        deltaY = movementStep;
    } else {
        return;
    }

    moveCopyBy(copy, deltaX, deltaY);
    event.preventDefault();
    event.stopPropagation();
}

function handleCopyResetClick(event) {
    const copy = event.currentTarget.closest('.page-copy');
    const moveButton = copy.querySelector('.copy-drag-handle');

    resetCopyPosition(copy);
    moveButton.focus();
    event.preventDefault();
    event.stopPropagation();
}

function updateCopySizeButton(copy, isCollapsed) {
    const sizeButton = copy.querySelector('.copy-size-button');

    if (!sizeButton) {
        return;
    }

    sizeButton.textContent = isCollapsed
        ? 'Show words'
        : 'Shrink words';
    sizeButton.setAttribute('aria-expanded', String(!isCollapsed));
    sizeButton.setAttribute(
        'aria-label',
        isCollapsed
            ? 'Show all the words on this page'
            : 'Shrink the words to a small control so more art is visible'
    );
}

function handleCopySizeClick(event) {
    const copy = event.currentTarget.closest('.page-copy');
    const isCollapsed = !copy.classList.contains('is-collapsed');

    copy.classList.toggle('is-collapsed', isCollapsed);
    updateCopySizeButton(copy, isCollapsed);
    moveCopyBy(copy, 0, 0);
    event.preventDefault();
    event.stopPropagation();
}

function createCopyMovementControls() {
    const copies = storyTrack.querySelectorAll('.page-copy');

    for (let index = 0; index < copies.length; index += 1) {
        const tools = document.createElement('div');
        const moveButton = document.createElement('button');
        const grip = document.createElement('span');
        const label = document.createElement('span');
        const sizeButton = document.createElement('button');
        const resetButton = document.createElement('button');

        tools.className = 'copy-move-tools';
        moveButton.className = 'copy-drag-handle';
        moveButton.type = 'button';
        moveButton.setAttribute(
            'aria-label',
            'Move the words on this page. Drag, use arrow keys, or press Home to reset.'
        );
        moveButton.title = 'Drag the words, or use the arrow keys. Hold Shift for larger steps.';
        grip.className = 'copy-move-grip';
        grip.setAttribute('aria-hidden', 'true');
        grip.textContent = '✥';
        label.className = 'copy-move-label';
        label.textContent = 'Move words';
        sizeButton.className = 'copy-size-button';
        sizeButton.type = 'button';
        sizeButton.textContent = 'Shrink words';
        sizeButton.setAttribute('aria-expanded', 'true');
        sizeButton.setAttribute(
            'aria-label',
            'Shrink the words to a small control so more art is visible'
        );
        resetButton.className = 'copy-reset-button';
        resetButton.type = 'button';
        resetButton.hidden = true;
        resetButton.textContent = 'Reset';
        resetButton.setAttribute(
            'aria-label',
            'Reset the words to their original position'
        );

        moveButton.append(grip, label);
        tools.append(moveButton, sizeButton, resetButton);
        copies[index].append(tools);
        moveButton.addEventListener('pointerdown', handleCopyDragStart);
        moveButton.addEventListener('pointermove', handleCopyDragMove);
        moveButton.addEventListener('pointerup', finishCopyDrag);
        moveButton.addEventListener('pointercancel', finishCopyDrag);
        moveButton.addEventListener('lostpointercapture', handleCopyCaptureLost);
        moveButton.addEventListener('keydown', handleCopyMoveKeydown);
        sizeButton.addEventListener('click', handleCopySizeClick);
        resetButton.addEventListener('click', handleCopyResetClick);
    }
}

function keepCopyPositionsVisible() {
    for (let index = 0; index < pages.length; index += 1) {
        const copy = pages[index].querySelector('.page-copy');

        if (copy) {
            moveCopyBy(copy, 0, 0);
        }
    }
}

function getSelectedVoiceLabel() {
    if (!voiceSelect) {
        return 'the browser voice';
    }

    const selectedOption = voiceSelect.options[voiceSelect.selectedIndex];

    return selectedOption
        ? selectedOption.textContent.trim()
        : 'the browser voice';
}

function updateNarrationStatus(message) {
    if (narrationStatus) {
        narrationStatus.textContent = message;
    }
}

function updateVoiceOptions(voices) {
    const englishVoices = voices.filter(
        function isEnglishVoice(voice) {
            return /^en(?:[-_]|$)/i.test(voice.lang);
        }
    );
    const defaultVoice = englishVoices.find(
        function isGoogleUSEnglish(voice) {
            return voice.name === 'Google US English';
        }
    ) || englishVoices.find(
        function isGoogleEnglish(voice) {
            return /google/i.test(voice.name);
        }
    ) || englishVoices.find(
        function isDefaultEnglish(voice) {
            return voice.default;
        }
    ) || englishVoices[0];
    const requestedVoice = preferredVoice ?? (
        narrationActive ? voiceSelect.value : null
    );
    const savedVoice = voices.find(
        function matchesPreferredVoice(voice) {
            return voice.id === requestedVoice;
        }
    );

    voiceSelect.replaceChildren(new Option('Browser default', ''));

    for (const voice of voices) {
        voiceSelect.add(new Option(voice.name + ' · ' + voice.lang, voice.id));
    }

    if (requestedVoice && !savedVoice) {
        voiceSelect.add(
            new Option(requestedVoice + ' · waiting for this voice', requestedVoice)
        );
    }

    voiceSelect.value = requestedVoice ?? defaultVoice?.id ?? '';

    if (narrationReady && !narrationActive) {
        updateNarrationStatus('Ready to read with ' + getSelectedVoiceLabel() + '.');
    }
}

function updateNarrationButton(isReading, label, isBusy = false) {
    narrationActive = isReading;
    readButton.disabled = !narrationReady;
    readButton.setAttribute('aria-pressed', String(isReading));
    readButton.setAttribute('aria-busy', String(isBusy));
    readButton.setAttribute(
        'aria-label',
        isReading ? 'Stop reading' : 'Read this page aloud'
    );
    readButtonLabel.textContent = label || (
        isReading
            ? 'Stop reading'
            : 'Read this page'
    );

    if (voiceControl) {
        voiceControl.setAttribute(
            'aria-disabled',
            String(isReading || !narrationReady)
        );
    }

    if (voiceSelect) {
        voiceSelect.disabled = isReading || !narrationReady;
    }
}

function clearNarrationError() {
    if (narrationStatus) {
        delete narrationStatus.dataset.speechStatusCode;
    }
}

function reportApplicationError(error) {
    if (typeof globalThis.reportError === 'function') {
        globalThis.reportError(error);
        return;
    }

    console.error(error);
}

function handleSpeechPlaybackState(detail) {
    if (detail.state === 'ended') {
        handleNarrationEnd();
        return;
    }

    if (detail.state === 'error') {
        const error = new Error(detail.message);
        error.code = detail.code;
        handleUnexpectedNarrationFailure(error);
        return;
    }

    if (detail.state === 'buffering') {
        updateNarrationButton(true, 'Stop reading', true);
        updateNarrationStatus('Preparing browser speech. You can stop reading at any time.');
        return;
    }

    if (
        detail.state === 'playing'
        || detail.state === 'pausing'
    ) {
        clearNarrationError();
        updateNarrationButton(true, 'Stop reading');
        updateNarrationStatus('Reading this page with ' + getSelectedVoiceLabel() + '.');
    }
}

async function beginPageNarration(passages, voice, revision) {
    try {
        await jujuSpeech.read(
            {passages, voice}
        );
        // The SDK's ended event, not prepare(), reports the final spoken word.
    } catch (error) {
        if (revision !== narrationRevision) {
            reportApplicationError(error);
            return;
        }

        handleUnexpectedNarrationFailure(error);
    }
}

function handleUnexpectedNarrationFailure(error) {
    narrationRevision += 1;
    updateNarrationButton(false);
    narrationStatus.dataset.speechStatusCode = error?.code
        || 'ARCANE_AI_TTS_FAILED';
    updateNarrationStatus(
        'Read aloud could not finish. Try another voice or select Read this page again. The visual story remains available.'
    );
    reportApplicationError(error);
}

function stopNarration() {
    narrationRevision += 1;

    try {
        jujuSpeech?.stop();
        if (jujuSpeech?.inspect().playbackState === 'error') {
            updateNarrationStatus('Read aloud could not stop. Close this page to stop narration.');
            return;
        }
    } catch (error) {
        reportApplicationError(error);
        updateNarrationStatus('Read aloud could not stop. Close this page to stop narration.');
        return;
    }

    if (narrationReady) {
        updateNarrationButton(false);
        updateNarrationStatus('Ready to read with ' + getSelectedVoiceLabel() + '.');
    }
}

function updateReaderState(index) {
    if (pages.length === 0) {
        return;
    }

    currentPageIndex = Math.max(0, Math.min(index, pages.length - 1));
    const focusedPage = document.activeElement
        ? document.activeElement.closest('.story-page')
        : null;

    if (focusedPage && focusedPage !== pages[currentPageIndex]) {
        readerView.focus(
            {
                preventScroll: true
            }
        );
    }

    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
        const isCurrent = pageIndex === currentPageIndex;

        pages[pageIndex].classList.toggle(
            'is-current',
            isCurrent
        );
        pages[pageIndex].toggleAttribute('inert', !isCurrent);
        pages[pageIndex].setAttribute(
            'aria-hidden',
            isCurrent ? 'false' : 'true'
        );
    }

    const dots = progressDots.children;

    for (let dotIndex = 0; dotIndex < dots.length; dotIndex += 1) {
        const isCurrent = dotIndex === currentPageIndex;

        dots[dotIndex].classList.toggle('is-current', isCurrent);
        dots[dotIndex].setAttribute(
            'aria-current',
            isCurrent ? 'page' : 'false'
        );
    }

    const activeDot = dots[currentPageIndex];

    if (activeDot) {
        const dotLeft = activeDot.offsetLeft;
        const dotRight = dotLeft + activeDot.offsetWidth;
        const viewLeft = progressDots.scrollLeft;
        const viewRight = viewLeft + progressDots.clientWidth;

        if (dotLeft < viewLeft) {
            progressDots.scrollLeft = dotLeft;
        } else if (dotRight > viewRight) {
            progressDots.scrollLeft = dotRight - progressDots.clientWidth;
        }
    }

    const currentLabel = pages[currentPageIndex].dataset.pageLabel
        || 'Page ' + (currentPageIndex + 1);

    previousButton.disabled = currentPageIndex === 0;
    nextButton.disabled = currentPageIndex === pages.length - 1;
    statusText.textContent = currentLabel
        + ' · '
        + (currentPageIndex + 1)
        + ' of '
        + pages.length;
}

function goToPage(index, useSmoothScroll = true) {
    if (pages.length === 0) {
        return;
    }

    const safeIndex = Math.max(0, Math.min(index, pages.length - 1));
    const pageWidth = storyTrack.clientWidth;

    stopNarration();
    storyTrack.scrollTo(
        {
            left: pageWidth * safeIndex,
            behavior: useSmoothScroll ? 'smooth' : 'auto'
        }
    );
    updateReaderState(safeIndex);
}

function finishOpeningBook() {
    storyTrack.scrollLeft = 0;
    updateReaderState(0);
    readerView.focus(
        {
            preventScroll: true
        }
    );
}

function openBookById(bookId, sourceButton) {
    const book = BOOKS[bookId];

    if (!book) {
        return;
    }

    const template = document.querySelector('#' + book.templateId);

    if (!template) {
        return;
    }

    if (window.location.hash !== '#book/' + bookId) {
        window.history.pushState(null, '', '#book/' + bookId);
    }
    moveMusicButton(readerMusicSlot);
    applyBookMusicTrack(book);
    stopNarration();
    lastOpenButton = sourceButton || lastOpenButton;
    currentBookId = bookId;
    currentPageIndex = 0;
    storyTrack.replaceChildren(template.content.cloneNode(true));
    pages = Array.from(storyTrack.querySelectorAll('.story-page'));
    createCopyMovementControls();
    createProgressDots();
    chapterLabel.textContent = book.title;
    readerView.dataset.book = bookId;
    readerView.setAttribute('aria-label', book.title + ' story reader');
    libraryView.hidden = true;
    readerView.hidden = false;
    pageBody.classList.add('is-reading');
    document.title = book.title + ' | Juliet’s Grand Adventures';
    window.requestAnimationFrame(finishOpeningBook);
}

function focusLastOpenButton() {
    if (lastOpenButton) {
        lastOpenButton.focus();
    }
}

function cancelPageSwipe() {
    if (!activePageSwipe) {
        return;
    }

    const swipe = activePageSwipe;
    activePageSwipe = null;
    storyTrack.classList.remove('is-swiping');

    if (
        swipe.dragging
        && typeof storyTrack.hasPointerCapture === 'function'
        && storyTrack.hasPointerCapture(swipe.pointerId)
    ) {
        storyTrack.releasePointerCapture(swipe.pointerId);
    }
}

function handleTrackPointerDown(event) {
    if (event.pointerType === 'touch') {
        return;
    }

    if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
    }

    if (activeCopyDrag || activePageSwipe || pages.length < 2) {
        return;
    }

    if (
        event.target.closest(
            'button, a, select, input, textarea, .copy-move-tools, .admiral-chapter-text'
        )
    ) {
        return;
    }

    activePageSwipe = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startScrollLeft: storyTrack.scrollLeft,
        startIndex: currentPageIndex,
        startTime: performance.now(),
        lastDeltaX: 0,
        dragging: false
    };
}

function handleTrackPointerMove(event) {
    if (!activePageSwipe || event.pointerId !== activePageSwipe.pointerId) {
        return;
    }

    const deltaX = event.clientX - activePageSwipe.startX;
    const deltaY = event.clientY - activePageSwipe.startY;

    if (!activePageSwipe.dragging) {
        if (Math.hypot(deltaX, deltaY) < 8) {
            return;
        }

        if (Math.abs(deltaY) > Math.abs(deltaX) * 1.2) {
            activePageSwipe = null;
            return;
        }

        activePageSwipe.dragging = true;
        storyTrack.classList.add('is-swiping');

        if (typeof storyTrack.setPointerCapture === 'function') {
            try {
                storyTrack.setPointerCapture(event.pointerId);
            } catch {
                // Ignore capture errors on synthetic pointers.
            }
        }

        window.getSelection?.()?.removeAllRanges?.();
    }

    activePageSwipe.lastDeltaX = deltaX;
    storyTrack.scrollLeft = activePageSwipe.startScrollLeft - deltaX;
    event.preventDefault();
}

function finishTrackSwipe(event) {
    if (!activePageSwipe || event.pointerId !== activePageSwipe.pointerId) {
        return;
    }

    const swipe = activePageSwipe;
    activePageSwipe = null;
    storyTrack.classList.remove('is-swiping');

    if (
        swipe.dragging
        && typeof storyTrack.hasPointerCapture === 'function'
        && storyTrack.hasPointerCapture(event.pointerId)
    ) {
        try {
            storyTrack.releasePointerCapture(event.pointerId);
        } catch {
            // Ignore capture release errors.
        }
    }

    if (!swipe.dragging) {
        return;
    }

    suppressNextTrackClick = true;
    window.requestAnimationFrame(function clearSuppressedTrackClick() {
        suppressNextTrackClick = false;
    });

    const pageWidth = storyTrack.clientWidth || 1;
    const deltaX = Number.isFinite(event.clientX)
        ? event.clientX - swipe.startX
        : swipe.lastDeltaX;
    const elapsedMs = Math.max(1, performance.now() - swipe.startTime);
    const velocity = Math.abs(deltaX) / elapsedMs;
    const distanceThreshold = Math.min(120, pageWidth * 0.14);
    let targetIndex = Math.round(storyTrack.scrollLeft / pageWidth);

    if (deltaX <= -distanceThreshold || (deltaX <= -28 && velocity >= 0.35)) {
        targetIndex = Math.min(pages.length - 1, swipe.startIndex + 1);
    } else if (deltaX >= distanceThreshold || (deltaX >= 28 && velocity >= 0.35)) {
        targetIndex = Math.max(0, swipe.startIndex - 1);
    }

    goToPage(targetIndex, true);
}

function handleTrackPointerCancel(event) {
    if (!activePageSwipe || event.pointerId !== activePageSwipe.pointerId) {
        return;
    }

    const wasDragging = activePageSwipe.dragging;
    cancelPageSwipe();

    if (wasDragging && storyTrack.clientWidth > 0) {
        goToPage(Math.round(storyTrack.scrollLeft / storyTrack.clientWidth), true);
    }
}

function handleTrackWheel(event) {
    if (readerView.hidden || pages.length < 2 || event.ctrlKey) {
        return;
    }

    if (event.target.closest('.admiral-chapter-text')) {
        return;
    }

    const absX = Math.abs(event.deltaX);
    const absY = Math.abs(event.deltaY);

    if (absY <= absX || absY < 16) {
        return;
    }

    const now = performance.now();
    event.preventDefault();

    if (now < wheelTurnCooldownUntil) {
        return;
    }

    wheelTurnCooldownUntil = now + 320;
    goToPage(currentPageIndex + (event.deltaY > 0 ? 1 : -1), true);
}

function handleTrackDragStart(event) {
    event.preventDefault();
}

function returnToLibrary(updateLocation = true) {
    if (readerView.hidden) {
        return;
    }

    if (updateLocation) window.history.pushState(null, '', '#library');
    stopNarration();
    cancelCopyDrag();
    cancelPageSwipe();
    moveMusicButton(libraryMusicSlot);
    applyBookMusicTrack(null);
    readerView.hidden = true;
    libraryView.hidden = false;
    pageBody.classList.remove('is-reading');
    storyTrack.replaceChildren();
    progressDots.replaceChildren();
    pages = [];
    currentBookId = '';
    currentPageIndex = 0;
    document.title = 'Juliet’s Grand Adventures';
    if (updateLocation) window.requestAnimationFrame(focusLastOpenButton);
}

function handleOpenBookClick(event) {
    openBookById(
        event.currentTarget.dataset.openBook,
        event.currentTarget
    );
}

function handlePreviousClick() {
    goToPage(currentPageIndex - 1);
}

function handleNextClick() {
    goToPage(currentPageIndex + 1);
}

function handleLibraryClick() {
    returnToLibrary();
}

function handleReaderBrandClick() {
    goToPage(0);
}

function handleStoryActionClick(event) {
    if (suppressNextTrackClick) {
        event.preventDefault();
        event.stopPropagation();
        return;
    }

    const control = event.target.closest('[data-story-action]');

    if (!control) {
        return;
    }

    if (control.dataset.storyAction === 'begin') {
        goToPage(1);
    }

    if (control.dataset.storyAction === 'again') {
        goToPage(0);
    }

    if (control.dataset.storyAction === 'play-song') {
        handleMusicButtonClick();
    }
}

function handleProgressClick(event) {
    const dot = event.target.closest('.progress-dot');

    if (!dot) {
        return;
    }

    goToPage(Number(dot.dataset.pageIndex));
}

function handleKeydown(event) {
    if (readerView.hidden) {
        return;
    }

    if (event.key === 'Escape') {
        event.preventDefault();
        returnToLibrary();
        return;
    }

    if (event.target.closest('.admiral-chapter-text') && (
        event.key === 'PageDown'
        || event.key === 'PageUp'
        || event.key === 'Home'
        || event.key === 'End'
    )) {
        return;
    }

    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        goToPage(currentPageIndex + 1);
    }

    if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        goToPage(currentPageIndex - 1);
    }

    if (event.key === 'Home') {
        event.preventDefault();
        goToPage(0);
    }

    if (event.key === 'End') {
        event.preventDefault();
        goToPage(pages.length - 1);
    }
}

function syncPageFromScroll() {
    scrollFrame = 0;

    if (activePageSwipe?.dragging) {
        return;
    }

    const pageWidth = storyTrack.clientWidth;

    if (pageWidth === 0 || pages.length === 0) {
        return;
    }

    const nearestIndex = Math.round(storyTrack.scrollLeft / pageWidth);

    if (nearestIndex !== currentPageIndex) {
        stopNarration();
        updateReaderState(nearestIndex);
    }
}

function handleTrackScroll() {
    if (scrollFrame !== 0) {
        return;
    }

    scrollFrame = window.requestAnimationFrame(syncPageFromScroll);
}

function collectNarrationPassages(page) {
    const passages = page.querySelectorAll('[data-narrate]');
    const narrationPassages = [];

    for (let index = 0; index < passages.length; index += 1) {
        const passage = passages[index].cloneNode(true);
        const lineBreaks = passage.querySelectorAll('br');

        for (let breakIndex = 0; breakIndex < lineBreaks.length; breakIndex += 1) {
            lineBreaks[breakIndex].replaceWith('\n');
        }

        const passageText = passage.textContent;

        if (passageText) {
            narrationPassages.push(
                {
                    text: passageText,
                    pauseMs: PASSAGE_BREAK_PAUSE_MS
                }
            );
        }
    }

    if (narrationPassages.length > 0) {
        narrationPassages[narrationPassages.length - 1].pauseMs = 0;
    }

    return narrationPassages;
}

function handleNarrationEnd() {
    narrationRevision += 1;
    clearNarrationError();
    updateNarrationButton(false);
    updateNarrationStatus('Ready to read with ' + getSelectedVoiceLabel() + '.');
}

function handleReadClick() {
    if (!narrationReady || !jujuSpeech || pages.length === 0) {
        return;
    }

    if (narrationActive) {
        stopNarration();
        return;
    }

    const passages = collectNarrationPassages(pages[currentPageIndex]);

    if (passages.length === 0) {
        updateNarrationStatus('This page has no text to read.');
        return;
    }

    const revision = ++narrationRevision;

    clearNarrationError();
    updateNarrationButton(true, 'Stop reading', true);
    updateNarrationStatus('Starting narration with ' + getSelectedVoiceLabel() + '.');
    beginPageNarration(passages, voiceSelect.value, revision).catch(handleUnexpectedNarrationFailure);
}

function restoreVoicePreference() {
    try {
        preferredVoice = window.localStorage.getItem(VOICE_STORAGE_KEY);
    } catch (error) {
        // Voice persistence is optional when storage is unavailable.
        reportApplicationError(error);
    }
}

function handleVoiceChange() {
    preferredVoice = voiceSelect.value;
    stopNarration();

    try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, voiceSelect.value);
    } catch (error) {
        // The current selection still works when storage is unavailable.
        reportApplicationError(error);
    }

    updateNarrationStatus('Ready to read with ' + getSelectedVoiceLabel() + '.');
}

function applyNarrationUnavailable(error) {
    narrationReady = false;
    updateNarrationButton(false, 'Read aloud unavailable');
    readButton.disabled = true;
    readButton.setAttribute('aria-label', 'Read aloud unavailable');
    readButton.title = 'This browser could not provide read aloud. Try a browser with Web Speech synthesis.';

    if (voiceControl) {
        voiceControl.setAttribute('aria-disabled', 'true');
    }

    if (voiceSelect) {
        voiceSelect.disabled = true;
    }

    narrationStatus.dataset.speechStatusCode = error?.code
        || 'ARCANE_AI_BROWSER_SPEECH_UNAVAILABLE';
    updateNarrationStatus(
        'This browser could not provide read aloud. The visual story remains available.'
    );
}

async function initializeNarration() {
    readButton.disabled = true;
    readButton.setAttribute('aria-busy', 'true');
    updateNarrationStatus('Loading browser voices…');

    try {
        jujuSpeech = createJuJuSpeech(
            {
                onState: handleSpeechPlaybackState,
                onVoices: updateVoiceOptions
            }
        );
        await jujuSpeech.initialize();
        narrationReady = true;
        clearNarrationError();
        readButton.disabled = false;
        readButton.removeAttribute('title');
        readButton.setAttribute('aria-label', 'Read this page aloud');
        updateNarrationButton(false);
        updateNarrationStatus(
            'Ready to read with ' + getSelectedVoiceLabel() + '.'
        );
    } catch (error) {
        applyNarrationUnavailable(error);
        reportApplicationError(error);
    } finally {
        readButton.setAttribute('aria-busy', 'false');
    }
}

function ignoreSpeechDisposeError(error) {
    console.error(error);
}

function handlePageHide(event) {
    stopNarration();
    backgroundMusic.pause();

    if (!event.persisted && jujuSpeech) {
        jujuSpeech.dispose().catch(ignoreSpeechDisposeError);
    }
}

function handleResize() {
    if (readerView.hidden || pages.length === 0) {
        return;
    }

    keepCopyPositionsVisible();
    storyTrack.scrollLeft = storyTrack.clientWidth * currentPageIndex;
}

function showLibraryRoute() {
    const hash = window.location.hash;
    const search = window.location.search || '';
    if (hash === '#lore' || hash.startsWith('#lore/')) {
        window.location.replace('./lore.html' + search);
        return;
    }
    if (hash === '#characters') {
        window.location.replace('./characters.html' + search);
        return;
    }
    if (hash.startsWith('#character/')) {
        const id = decodeURIComponent(hash.substring('#character/'.length));
        const params = new URLSearchParams(search);
        params.set('id', id);
        window.location.replace('./character.html?' + params.toString());
        return;
    }
    if (hash.startsWith('#book/') && BOOKS[hash.substring('#book/'.length)]) {
        openBookById(hash.substring('#book/'.length));
        return;
    }
    returnToLibrary(false);
    libraryView.hidden = false;
    document.title = 'Juliet’s Grand Adventures';
}

for (let index = 0; index < openBookButtons.length; index += 1) {
    openBookButtons[index].addEventListener('click', handleOpenBookClick);
}

backgroundMusic.volume = BACKGROUND_MUSIC_VOLUME;
musicButton.addEventListener('click', handleMusicButtonClick);
backgroundMusic.addEventListener('play', handleBackgroundMusicPlay);
backgroundMusic.addEventListener('pause', handleBackgroundMusicPause);
backgroundMusic.addEventListener('ended', handleBackgroundMusicPause);
backgroundMusic.addEventListener('error', handleBackgroundMusicError);
updateMusicButton();

restoreVoicePreference();

if (voiceSelect) {
    voiceSelect.disabled = true;
    voiceSelect.addEventListener('change', handleVoiceChange);
}

initializeNarration().catch(handleUnexpectedNarrationFailure);

previousButton.addEventListener('click', handlePreviousClick);
nextButton.addEventListener('click', handleNextClick);
libraryButton.addEventListener('click', handleLibraryClick);
readerBrandButton.addEventListener('click', handleReaderBrandClick);
readButton.addEventListener('click', handleReadClick);
progressDots.addEventListener('click', handleProgressClick);
storyTrack.addEventListener('click', handleStoryActionClick);
storyTrack.addEventListener('dragstart', handleTrackDragStart);
storyTrack.addEventListener('pointerdown', handleTrackPointerDown);
storyTrack.addEventListener('pointermove', handleTrackPointerMove);
storyTrack.addEventListener('pointerup', finishTrackSwipe);
storyTrack.addEventListener('pointercancel', handleTrackPointerCancel);
storyTrack.addEventListener('lostpointercapture', handleTrackPointerCancel);
storyTrack.addEventListener(
    'wheel',
    handleTrackWheel,
    {
        passive: false
    }
);
storyTrack.addEventListener(
    'scroll',
    handleTrackScroll,
    {
        passive: true
    }
);
if ('onscrollend' in window) {
    storyTrack.addEventListener('scrollend', syncPageFromScroll, {
        passive: true
    });
}
window.addEventListener('keydown', handleKeydown);
window.addEventListener('resize', handleResize);
window.addEventListener('pagehide', handlePageHide);
window.addEventListener('hashchange', showLibraryRoute);
showLibraryRoute();
