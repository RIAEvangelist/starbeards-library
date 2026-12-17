import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

function readText(relativePath) {
    return fs.readFileSync(path.join(ROOT_DIR, relativePath), 'utf8');
}

function readJson(relativePath) {
    return JSON.parse(readText(relativePath));
}

test('speech-consumer.mjs exports createJuJuSpeech and aligns SDK version with installed arcane-os', async () => {
    const installedSdkPkg = require('arcane-os/package.json');
    const speechConsumerSource = readText('speech-consumer.mjs');
    const mod = await import('../speech-consumer.mjs');

    assert.equal(typeof mod.createJuJuSpeech, 'function');
    assert.equal(mod.ARCANE_SDK_VERSION, installedSdkPkg.version);
    assert.notEqual(mod.ARCANE_SDK_VERSION, '0.54.1');

    // Browser import-map safety: no bare Node built-in or unmapped package.json ES imports.
    assert.doesNotMatch(
        speechConsumerSource,
        /from\s+['"](?:node:|arcane-os\/package\.json)/
    );
    assert.doesNotMatch(
        speechConsumerSource,
        /\bimport\s*\(\s*['"](?:node:|arcane-os\/package\.json)/
    );
});

test('arcane-os speech subpaths resolve cleanly in Node', async () => {
    const browserSpeechUrl = import.meta.resolve('arcane-os/ai/browser-speech');
    const speechPlaybackUrl = import.meta.resolve('arcane-os/speech-playback');

    assert.ok(browserSpeechUrl.endsWith('/browser-runtime/ai/browser-speech.mjs'));
    assert.ok(speechPlaybackUrl.endsWith('/runtime/arcane/modules/SpeechPlayback.js'));

    const browserSpeechMod = await import('arcane-os/ai/browser-speech');
    const speechPlaybackMod = await import('arcane-os/speech-playback');

    assert.equal(typeof browserSpeechMod.createBrowserSpeechSynthesisProvider, 'function');
    assert.equal(typeof speechPlaybackMod.default, 'function');
});

test('createJuJuSpeech handles browser-free fallback gracefully without document or speechSynthesis', async () => {
    const { createJuJuSpeech, ARCANE_SDK_VERSION } = await import('../speech-consumer.mjs');
    const installedSdkPkg = require('arcane-os/package.json');

    const speech = createJuJuSpeech({
        onState() {},
        onVoices() {}
    });

    const snapshot = speech.inspect();
    assert.equal(snapshot.sdkVersion, ARCANE_SDK_VERSION);
    assert.equal(snapshot.sdkVersion, installedSdkPkg.version);
    assert.equal(snapshot.playbackState, 'idle');
    assert.equal(snapshot.provider.state, 'unloaded');
    assert.equal(snapshot.provider.loaded, false);
    assert.deepEqual(snapshot.voices, []);

    await assert.rejects(
        () => speech.initialize(),
        (error) => error?.code === 'ARCANE_AI_SPEECH_SYNTHESIS_UNAVAILABLE'
    );

    speech.stop();
    await speech.dispose();
    await speech.dispose();
});

test('createJuJuSpeech integrates cleanly with mocked SpeechPlayback and voice catalog', async () => {
    const { createJuJuSpeech } = await import('../speech-consumer.mjs');

    const stateEvents = [];
    const voiceUpdates = [];
    const calls = {
        prepare: [],
        stop: 0,
        destroy: 0,
        load: 0,
        dispose: 0,
        unsubscribe: 0
    };

    class MockSpeechPlayback {
        constructor({ audio, speech, speed, onState }) {
            this.audio = audio;
            this.speech = speech;
            this.speed = speed;
            this.onState = onState;
            this.state = 'idle';
        }

        async prepare(options) {
            calls.prepare.push(options);
            this.state = 'playing';
            this.onState?.({ state: 'playing' });
            return { ready: true, played: true };
        }

        stop() {
            calls.stop += 1;
            this.state = 'idle';
            this.onState?.({ state: 'idle' });
        }

        destroy() {
            calls.destroy += 1;
            this.state = 'destroyed';
        }
    }

    const fakeVoices = [
        { id: 'voice-starbeard', name: 'Starbeard', lang: 'en-US', default: true }
    ];

    function createMockProvider() {
        let state = 'unloaded';
        return {
            async load() {
                calls.load += 1;
                state = 'ready';
            },
            subscribeCatalog(callback) {
                callback([{ voices: fakeVoices }]);
                return () => {
                    calls.unsubscribe += 1;
                };
            },
            status() {
                return { state, loaded: state === 'ready' };
            },
            catalog() {
                return [{ voices: fakeVoices }];
            },
            async dispose() {
                calls.dispose += 1;
                state = 'disposed';
            }
        };
    }

    const speech = createJuJuSpeech({
        onState: (detail) => stateEvents.push(detail),
        onVoices: (voices) => voiceUpdates.push(voices),
        PlaybackClass: MockSpeechPlayback,
        createProvider: createMockProvider
    });

    await speech.initialize();
    assert.equal(calls.load, 1);
    assert.deepEqual(voiceUpdates, [fakeVoices]);

    const readResult = await speech.read({
        passages: [
            { text: 'Hello Starbeard.', pauseMs: 300 },
            { text: 'Time to fly!', pauseMs: 0 }
        ],
        voice: 'voice-starbeard'
    });
    assert.deepEqual(readResult, { ready: true, played: true });
    assert.deepEqual(calls.prepare, [
        {
            parts: [
                { input: 'Hello Starbeard.', pauseAfterMs: 300 },
                { input: 'Time to fly!', pauseAfterMs: 0 }
            ],
            voice: 'voice-starbeard',
            autoplay: true
        }
    ]);

    const inspection = speech.inspect();
    assert.equal(inspection.playbackState, 'playing');
    assert.equal(inspection.provider.loaded, true);
    assert.deepEqual(inspection.voices, fakeVoices);

    speech.stop();
    assert.equal(calls.stop, 1);
    assert.deepEqual(stateEvents.map((e) => e.state), ['playing', 'idle']);

    await speech.dispose();
    await speech.dispose();
    assert.equal(calls.unsubscribe, 1);
    assert.equal(calls.destroy, 1);
    assert.equal(calls.dispose, 1);
});

test('arcane-app.json and arcane-package.json validate cleanly with schemaVersion 2 and existing includes', () => {
    const appConfig = readJson('arcane-app.json');
    const pkgConfig = readJson('arcane-package.json');

    assert.equal(appConfig.schemaVersion, 2);
    assert.equal(appConfig.id, 'juju-grand-adventures');
    assert.equal(appConfig.package?.entry, 'index.html');
    assert.equal(appConfig.package?.strategy, 'static');
    assert.ok(Array.isArray(appConfig.package?.include));
    assert.ok(appConfig.package.include.includes('speech-consumer.mjs'));
    assert.ok(appConfig.package.include.includes('manuscripts/canon'));
    assert.ok(appConfig.targets?.includes('browser'));

    for (const entry of appConfig.package.include) {
        assert.ok(
            fs.existsSync(path.join(ROOT_DIR, entry)),
            `Missing included path in arcane-app.json: ${entry}`
        );
    }

    assert.equal(pkgConfig.id, appConfig.id);
    assert.equal(pkgConfig.version, appConfig.version);
    assert.equal(pkgConfig.entry, appConfig.package.entry);
    assert.equal(pkgConfig.strategy, appConfig.package.strategy);
    assert.deepEqual(pkgConfig.include, appConfig.package.include);
});

test('index.html import map, base href, assets, and canonical manuscripts validate cleanly', () => {
    const html = readText('index.html');
    const appSource = readText('app.js');

    assert.match(html, /<base\s+href="\.\/">/i);

    const importMapMatch = html.match(
        /<script\s+type="importmap"\s+data-arcane-import-map>\s*([\s\S]*?)\s*<\/script>/i
    );
    assert.ok(importMapMatch, 'Expected <script type="importmap" data-arcane-import-map> in index.html');

    const importMap = JSON.parse(importMapMatch[1]);
    assert.ok(importMap.imports && typeof importMap.imports === 'object');

    const requiredSpecifiers = [
        'arcane-os/ai/browser-speech',
        'arcane-os/speech-playback',
        'arcane-os/modules/ThemeBootstrap.js'
    ];
    for (const specifier of requiredSpecifiers) {
        const mappedPath = importMap.imports[specifier];
        assert.ok(mappedPath, `Import map missing required specifier: ${specifier}`);
        const cleanPath = mappedPath.replace(/^\.\//, '');
        assert.ok(
            fs.existsSync(path.join(ROOT_DIR, cleanPath)),
            `Import map target does not exist on disk: ${mappedPath}`
        );
    }

    assert.match(appSource, /from\s+['"]\.\/speech-consumer\.mjs['"]/);
    assert.match(html, /<script\s+type="module"\s+src="\.\/app\.js(?:\?[^"]*)?"><\/script>/i);

    // Check every local href/src asset referenced in index.html resolves to an existing file.
    const assetRefs = [...html.matchAll(/(?:src|href)="([^"]+)"/gi)]
        .map((match) => match[1])
        .filter((url) => !url.startsWith('http') && !url.startsWith('#') && !url.startsWith('data:'));

    assert.ok(assetRefs.length > 0, 'Expected local asset references in index.html');
    for (const ref of assetRefs) {
        const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
        if (!clean) {
            continue;
        }
        assert.ok(
            fs.existsSync(path.join(ROOT_DIR, clean)),
            `Missing local asset referenced in index.html: ${ref}`
        );
    }

    // Validate canonical manuscripts and web manifest.
    const manifest = readJson('manifest.json');
    assert.equal(manifest.start_url, './index.html');

    const requiredCanonFiles = [
        'manuscripts/canon/core.json',
        'manuscripts/canon/early-supporting.json',
        'manuscripts/canon/later-supporting.json',
        'manuscripts/canon/lore.json',
        'manuscripts/canon/origins.json',
        'manuscripts/canon/worlds-and-cosmos.json',
        'manuscripts/canon/world-and-chronology.md'
    ];
    for (const canonFile of requiredCanonFiles) {
        assert.ok(
            fs.existsSync(path.join(ROOT_DIR, canonFile)),
            `Missing canonical manuscript file: ${canonFile}`
        );
        if (canonFile.endsWith('.json')) {
            assert.doesNotThrow(() => readJson(canonFile));
        }
    }
});

test('.github/workflows/deploy-pages.yml validates cleanly for Arcane Pages deployment', () => {
    const workflow = readText('.github/workflows/deploy-pages.yml');

    assert.match(workflow, /branches:\s*\["main"\]/);
    assert.match(workflow, /workflow_dispatch:/);
    assert.match(workflow, /uses:\s*actions\/checkout@v4/);
    assert.match(workflow, /uses:\s*actions\/setup-node@v4/);
    assert.match(workflow, /node-version:\s*["']?22["']?/);
    assert.match(workflow, /run:\s*npm ci/);
    assert.match(workflow, /run:\s*npm run package/);
    assert.match(workflow, /run:\s*npm run verify/);
    assert.match(workflow, /touch dist\/juju-grand-adventures\/\.nojekyll/);
    assert.match(workflow, /uses:\s*actions\/upload-pages-artifact@v3/);
    assert.match(workflow, /path:\s*dist\/juju-grand-adventures/);
    assert.match(workflow, /uses:\s*actions\/deploy-pages@v4/);
});
