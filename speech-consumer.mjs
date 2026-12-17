import {createBrowserSpeechSynthesisProvider} from 'arcane-os/ai/browser-speech';
import SpeechPlayback from 'arcane-os/speech-playback';

const FALLBACK_ARCANE_SDK_VERSION = '1.0.0';

function resolveArcaneSdkVersion() {
    try {
        const nodeModule = globalThis.process?.getBuiltinModule?.('node:module');
        if (nodeModule && typeof nodeModule.createRequire === 'function') {
            const require = nodeModule.createRequire(import.meta.url);
            const sdkPackage = require('arcane-os/package.json');
            if (typeof sdkPackage?.version === 'string' && sdkPackage.version.trim()) {
                return sdkPackage.version.trim();
            }
        }
    } catch {
        // Static browser builds do not bundle arcane-os/package.json; use the aligned fallback.
    }

    return FALLBACK_ARCANE_SDK_VERSION;
}

export const ARCANE_SDK_VERSION = resolveArcaneSdkVersion();

function createFallbackAudioElement() {
    return {
        hidden: true,
        src: '',
        currentTime: 0,
        ended: false,
        addEventListener() {},
        removeEventListener() {},
        removeAttribute(name) {
            if (name === 'src') {
                this.src = '';
            }
        },
        load() {},
        pause() {},
        async play() {
            const error = new Error('Browser audio element is unavailable in this environment.');
            error.code = 'ARCANE_SPEECH_PLAYBACK_AUDIO_PLAYBACK_REJECTED';
            throw error;
        }
    };
}

export function createJuJuSpeech({
    onState,
    onVoices,
    audio,
    PlaybackClass = SpeechPlayback,
    createProvider = createBrowserSpeechSynthesisProvider
} = {}) {
    const provider = createProvider(
        {
            id: 'juju-grand-adventures-web-speech',
            model: {
                id: 'juju-browser-voices',
                name: 'Browser voices'
            }
        }
    );
    const audioElement = audio || (
        typeof globalThis.document?.createElement === 'function'
            ? globalThis.document.createElement('audio')
            : createFallbackAudioElement()
    );
    const playback = new PlaybackClass(
        {
            audio: audioElement,
            speech: provider,
            speed: 0.95,
            onState
        }
    );
    let unsubscribeVoices = null;
    let disposed = false;

    async function initialize() {
        await provider.load();

        if (disposed) {
            return;
        }

        unsubscribeVoices = provider.subscribeCatalog(
            function updateJuJuVoices(catalog) {
                onVoices?.(catalog[0].voices);
            }
        );
    }

    function read({passages, voice = null}) {
        return playback.prepare(
            {
                parts: passages.map(
                    function describeJuJuPassage(passage) {
                        return {
                            input: passage.text,
                            pauseAfterMs: passage.pauseMs
                        };
                    }
                ),
                voice: voice || null,
                autoplay: true
            }
        );
    }

    function stop() {
        playback.stop();
    }

    async function dispose() {
        if (disposed) {
            return;
        }

        disposed = true;
        unsubscribeVoices?.();
        playback.destroy();
        await provider.dispose();
    }

    function inspect() {
        return {
            sdkVersion: ARCANE_SDK_VERSION,
            provider: provider.status(),
            playbackState: playback.state,
            voices: provider.catalog()[0].voices
        };
    }

    return {initialize, read, stop, dispose, inspect};
}
