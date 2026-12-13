// Shared canonical library metadata and data loaders for Starbeard's Library multi-page guide.
export const BOOKS = {
    planets: {
        title: 'The Three Little Planets'
    },
    doughnut: {
        title: 'Starbeard and the Doughnut Planet Map'
    },
    moonlit: {
        title: 'The Song of the Moonlit Blossom Planet'
    },
    sockCaper: {
        title: 'The Great Galactic Sock Caper'
    },
    pluto: {
        title: 'The Treasure of Pluto and the Luminous Labyrinth'
    },
    starwater: {
        title: 'Starbeard and the Starwater'
    },
    whenStarAppeared: {
        title: 'When Star First Appeared'
    },
    admiralPigeonOne: {
        title: 'The Little Pigeon in the Great Stone Wall'
    },
    admiralPigeonTwo: {
        title: 'The Pigeon Beyond the Sky'
    },
    admiralPigeonThree: {
        title: "Admiral of the Pigeon's Poop Deck"
    },
    prismGalaxy: {
        title: 'The Runaway Cup'
    },
    voyageToYoseMight: {
        title: 'Captain Black Beard and the Voyage to Yose Might'
    },
    rabbitWar2025: {
        title: 'The Rabbit War of 2025'
    },
    blackbeardGoldenWhale: {
        title: 'Capt. Blackbeard: Voyage to Yose Might (Comic Issue One)'
    },
    starbeardPirateTreasure: {
        title: 'Starbeard’s Buried Pirate Treasure'
    },
    bodhiMandaCosmos: {
        title: 'Starlight, Hail & Rainbows at Bodhi Manda Zen Center'
    },
    washingtonTrainsForJuliet: {
        title: 'Voices for Juliet & Otto’s Great Washington Train Adventure'
    },
    ottoCosmicMudra: {
        title: 'Otto and the Cosmic Mudra'
    },
    herbieJoinsTheCrew: {
        title: 'The Day Herbie Joined the Crew'
    },
    southwestPeaceSign: {
        title: 'Southwest Wonders: Alien Jerky, Desert Blimps & The Stone Peace Sign'
    },
    redwoodSteamAndWhales: {
        title: 'Redwood Steam Trains, Rail Bikes & The Singing Whales'
    },
    greatEastCoastVoyage: {
        title: 'The Great East Coast Voyage: Mountain Cabins, Maple Valleys & Big-Apple Wonders'
    },
    galvestonThirtyEscalators: {
        title: 'Galveston Island: Rainforest Thunder & Thirty Escalator Rides'
    },
    whiteDragonsAndLabyrinth: {
        title: 'The White Dragons of the Blossom Temple & The River Stone Labyrinth'
    },
    goslingsSleptBesideUs: {
        title: 'The Day the Goslings Slept Beside Us'
    },
    julietSavesTheSeagull: {
        title: 'Juliet Saves the Seagull & The Harbor Master’s Helicopter Umbrellas'
    },
    bluebirdFarmFairyGarden: {
        title: 'Bluebird Farm, Tinkerbell & The Secret Fairy Garden'
    },
    unicornCrystalSlide: {
        title: 'The Unicorn Crystal Garden & The Lightning-Hair Slide'
    },
    littleMycologistStarWalk: {
        title: 'The Little Mycologist, The Ocean Vortex & The Star Walk'
    }
};

export const CATALOG_SOURCES = ['core', 'early-supporting', 'origins', 'later-supporting', 'worlds-and-cosmos'];

export const SECTION_META = {
    character: {
        page: 'characters.html',
        label: 'Characters',
        singular: 'Character',
        backLabel: '← Back to all characters'
    },
    vessel: {
        page: 'vessels.html',
        label: 'Ships & Vessels',
        singular: 'Ship / Vessel',
        backLabel: '← Back to ships & vessels'
    },
    plant: {
        page: 'plants.html',
        label: 'Plants & Flora',
        singular: 'Plant / Flora',
        backLabel: '← Back to plants & flora'
    },
    place: {
        page: 'places.html',
        label: 'Places & Communities',
        singular: 'Place / Community',
        backLabel: '← Back to places & communities'
    },
    cosmos: {
        page: 'cosmos.html',
        label: 'Planets & Cosmos',
        singular: 'Planet / Cosmos',
        backLabel: '← Back to planets & cosmos'
    }
};

let cachedCatalog = null;
let cachedLore = null;

export async function loadCatalog() {
    if (cachedCatalog) return cachedCatalog;
    const files = await Promise.all(
        CATALOG_SOURCES.map(async function loadSource(name) {
            const response = await fetch('./manuscripts/canon/' + name + '.json', { cache: 'no-cache' });
            if (!response.ok) {
                throw new Error('Could not open ' + name + ' canon entries.');
            }
            return response.json();
        })
    );
    cachedCatalog = files.flat();
    return cachedCatalog;
}

export async function loadLore() {
    if (cachedLore) return cachedLore;
    const response = await fetch('./manuscripts/canon/lore.json', { cache: 'no-cache' });
    if (!response.ok) {
        throw new Error('Could not load canonical lore data.');
    }
    cachedLore = await response.json();
    return cachedLore;
}

export function getEntrySection(entry) {
    if (entry.section && SECTION_META[entry.section]) {
        return entry.section;
    }
    if (entry.kind === 'vessel') return 'vessel';
    if (entry.kind === 'plant') return 'plant';
    if (entry.kind === 'planet' || entry.kind === 'cosmos' || entry.kind === 'phenomenon') return 'cosmos';
    if (entry.kind === 'place' || entry.kind === 'group') return 'place';
    return 'character';
}

export function hasCustomModelSheets(entry) {
    const sheets = entry.production && Array.isArray(entry.production.sheets) ? entry.production.sheets : [];
    return sheets.some(function isCustom(s) {
        return s.stage !== 'Book Reference Plate';
    });
}

export function hasModelSheets(entry) {
    return Boolean(entry.production && Array.isArray(entry.production.sheets) && entry.production.sheets.length > 0);
}

export function hasProductionSpec(entry) {
    return Boolean(
        entry.production && (
            (Array.isArray(entry.production.sheets) && entry.production.sheets.length > 0)
            || (Array.isArray(entry.production.palette) && entry.production.palette.length > 0)
        )
    );
}

export function profileHref(id) {
    return './character.html?id=' + encodeURIComponent(id);
}

export function bookHref(storyId) {
    return './index.html#book/' + encodeURIComponent(storyId);
}

export function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
}

export function createEntryImage(entry, className) {
    if (!entry.image) {
        const symbol = el('div', '✦', className + ' character-symbol');
        symbol.setAttribute('aria-hidden', 'true');
        return symbol;
    }
    const image = document.createElement('img');
    image.className = className;
    image.src = entry.image;
    image.alt = entry.imageAlt || entry.name;
    image.loading = 'lazy';
    image.style.objectPosition = entry.imagePosition || 'center';
    return image;
}
