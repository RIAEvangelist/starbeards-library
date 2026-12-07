// Shared Daylight Star-Chart / Midnight Cosmos color-scheme toggle across all pages.
const THEME_STORAGE_KEY = 'juju-grand-adventures.color-scheme';
const darkSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');

export function resolveEffectiveColorScheme() {
    const explicit = document.documentElement.dataset.colorScheme;
    if (explicit === 'light' || explicit === 'dark') {
        return explicit;
    }
    return darkSchemeMedia.matches ? 'dark' : 'light';
}

export function syncThemeToggleButtons() {
    const buttons = document.querySelectorAll('[data-theme-toggle]');
    const isLight = resolveEffectiveColorScheme() === 'light';
    for (let index = 0; index < buttons.length; index += 1) {
        const button = buttons[index];
        button.textContent = isLight ? '☾ Midnight sky' : '☀ Daylight sky';
        button.setAttribute('aria-pressed', String(isLight));
        button.setAttribute(
            'aria-label',
            isLight
                ? 'Switch to midnight cosmos dark theme'
                : 'Switch to daylight star-chart light theme'
        );
    }
}

export function applyColorSchemePreference(scheme, persist = false) {
    if (scheme === 'light' || scheme === 'dark') {
        document.documentElement.dataset.colorScheme = scheme;
        if (persist) {
            try {
                window.localStorage.setItem(THEME_STORAGE_KEY, scheme);
            } catch {
                // Ignore private-browsing storage restrictions.
            }
        }
    } else {
        delete document.documentElement.dataset.colorScheme;
        if (persist) {
            try {
                window.localStorage.removeItem(THEME_STORAGE_KEY);
            } catch {
                // Ignore private-browsing storage restrictions.
            }
        }
    }
    syncThemeToggleButtons();
}

export function initColorSchemeToggle() {
    const params = new URLSearchParams(window.location.search);
    const queryScheme = params.get('theme') || params.get('color-scheme');
    if (queryScheme === 'light' || queryScheme === 'dark') {
        applyColorSchemePreference(queryScheme, true);
    } else if (queryScheme === 'auto') {
        applyColorSchemePreference(null, true);
    } else if (!document.documentElement.dataset.colorScheme) {
        try {
            const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
            if (saved === 'light' || saved === 'dark') {
                applyColorSchemePreference(saved, false);
            }
        } catch {
            // Ignore storage access failures.
        }
    }
    syncThemeToggleButtons();

    const buttons = document.querySelectorAll('[data-theme-toggle]');
    for (let index = 0; index < buttons.length; index += 1) {
        buttons[index].addEventListener('click', function handleThemeToggleClick() {
            const nextScheme = resolveEffectiveColorScheme() === 'light' ? 'dark' : 'light';
            applyColorSchemePreference(nextScheme, true);
        });
    }

    darkSchemeMedia.addEventListener?.('change', syncThemeToggleButtons);
}
