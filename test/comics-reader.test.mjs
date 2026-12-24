import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const EXPECTED_SLUGS = [
    'three-little-planets',
    'doughnut-planet-map',
    'starwater',
    'moonlit-blossom-planet',
    'great-galactic-sock-caper',
    'pluto-luminous-labyrinth',
    'little-pigeon-great-stone-wall',
    'pigeon-beyond-the-sky',
    'admiral-pigeons-poop-deck',
    'runaway-cup'
];

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB strict non-LFS cap

function readText(relativePath) {
    return fs.readFileSync(path.join(ROOT_DIR, relativePath), 'utf8');
}

function walkFiles(dirPath) {
    const out = [];
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
        if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') {
            continue;
        }
        const full = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            out.push(...walkFiles(full));
        } else {
            out.push(full);
        }
    }
    return out;
}

test('comics catalog.json contains all 10 comics and every WebP asset exists and is < 10 MB', () => {
    const catalog = JSON.parse(readText('assets/comics/catalog.json'));
    assert.equal(catalog.comicCount, 10);
    assert.equal(catalog.comics.length, 10);
    assert.equal(catalog.totalPages, 316);

    const slugs = catalog.comics.map((c) => c.slug);
    for (const expected of EXPECTED_SLUGS) {
        assert.ok(slugs.includes(expected), `Missing comic in catalog.json: ${expected}`);
    }

    for (const comic of catalog.comics) {
        assert.ok(comic.title && comic.title.length > 0);
        assert.ok(comic.pageCount > 0);
        assert.equal(comic.pages.length, comic.pageCount);
        assert.ok(Array.isArray(comic.chapters) && comic.chapters.length > 0);

        const thumbPath = path.join(ROOT_DIR, comic.coverThumb.replace(/^\.\//, ''));
        assert.ok(fs.existsSync(thumbPath), `Missing coverThumb: ${comic.coverThumb}`);
        assert.ok(fs.statSync(thumbPath).size > 0);
        assert.ok(fs.statSync(thumbPath).size < MAX_FILE_BYTES);

        for (const pageRef of comic.pages) {
            assert.match(pageRef, /\.webp$/i, `Expected WebP page asset: ${pageRef}`);
            const fullPath = path.join(ROOT_DIR, pageRef.replace(/^\.\//, ''));
            assert.ok(fs.existsSync(fullPath), `Missing comic page file: ${pageRef}`);
            const stat = fs.statSync(fullPath);
            assert.ok(stat.size > 1000, `Comic page looks unexpectedly empty: ${pageRef}`);
            assert.ok(stat.size < MAX_FILE_BYTES, `Comic page >= 10 MB: ${pageRef} (${stat.size} bytes)`);
        }
    }
});

test('repository contains zero files >= 10 MB and zero large PDFs outside ignored directories', () => {
    const files = walkFiles(ROOT_DIR);
    for (const file of files) {
        const stat = fs.statSync(file);
        const rel = path.relative(ROOT_DIR, file);
        assert.ok(
            stat.size < MAX_FILE_BYTES,
            `File exceeds 10 MB limit (${(stat.size / (1024 * 1024)).toFixed(2)} MB): ${rel}`
        );
        assert.ok(
            !rel.toLowerCase().endsWith('.pdf'),
            `Raw PDF should never be committed: ${rel}`
        );
    }
});

test('comics.html, comics.css, modules/comic-reader.js, and index.html links validate cleanly', () => {
    const comicsHtml = readText('comics.html');
    const indexHtml = readText('index.html');
    const appConfig = JSON.parse(readText('arcane-app.json'));
    const pkgConfig = JSON.parse(readText('arcane-package.json'));

    assert.ok(appConfig.package.include.includes('comics.html'));
    assert.ok(appConfig.package.include.includes('comics.css'));
    assert.ok(pkgConfig.include.includes('comics.html'));
    assert.ok(pkgConfig.include.includes('comics.css'));

    assert.match(comicsHtml, /G-1LR8S60Q5E/);
    assert.match(comicsHtml, /<link\s+rel="stylesheet"\s+href="\.\/styles\.css\?v=[^"]+">/);
    assert.match(comicsHtml, /<link\s+rel="stylesheet"\s+href="\.\/comics\.css\?v=[^"]+">/);
    assert.match(comicsHtml, /<script\s+type="module"\s+src="\.\/modules\/comic-reader\.js\?v=[^"]+"><\/script>/);

    const localRefs = [...comicsHtml.matchAll(/(?:src|href)="([^"]+)"/gi)]
        .map((m) => m[1])
        .filter((u) => !u.startsWith('http') && !u.startsWith('#') && !u.startsWith('data:'));

    for (const ref of localRefs) {
        const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
        assert.ok(fs.existsSync(path.join(ROOT_DIR, clean)), `Missing asset referenced in comics.html: ${ref}`);
    }

    for (const slug of EXPECTED_SLUGS) {
        assert.ok(
            indexHtml.includes(`./comics.html?comic=${slug}`),
            `index.html missing comic link for ${slug}`
        );
    }

    const navPages = [
        'art-bible.html',
        'character.html',
        'characters.html',
        'cosmos.html',
        'lore.html',
        'places.html',
        'plants.html',
        'vessels.html',
        'wonders.html'
    ];
    for (const page of navPages) {
        const content = readText(page);
        assert.ok(content.includes('href="./comics.html"'), `${page} missing Comics nav link`);
    }
});

test('comic reader implements double-buffered decode-before-swap transitions without black flash', () => {
    const readerJs = readText('modules/comic-reader.js');
    const readerCss = readText('comics.css');

    assert.match(readerJs, /img\.decode\(\)/);
    assert.match(readerJs, /renderToken/);
    assert.match(readerJs, /is-outgoing/);
    assert.match(readerJs, /is-current/);
    assert.match(readerJs, /is-crossfade-enter/);
    assert.match(readerJs, /prefers-reduced-motion:\s*reduce/);

    assert.match(readerCss, /grid-area:\s*1\s*\/\s*1/);
    assert.match(readerCss, /\.comic-book-spread\.is-outgoing/);
    assert.match(readerCss, /\.comic-book-spread\.is-current\.flip-next/);
    assert.match(readerCss, /\.comic-book-spread\.is-current\.is-crossfade-enter\.flip-next/);
    assert.match(readerCss, /58%\s*\{\s*opacity:\s*1;\s*\}/);
    assert.match(readerCss, /opacity:\s*0\.92;/);
    assert.match(readerCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    assert.doesNotMatch(readerCss, /filter:\s*brightness\(0\.88\)/);
});
