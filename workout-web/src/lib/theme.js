// Dark mode — standard in top-downloaded fitness apps (Strava, Nike
// Training Club, Hevy). 3-way preference (light/dark/system) persisted to
// localStorage; resolution to an actual light/dark value is a pure
// function so it's unit-testable without a DOM. DOM/localStorage/matchMedia
// access lives in the thin wrapper functions below and in
// stores/themeStore.ts, never in the pure logic itself.
const STORAGE_KEY = 'theme';
const VALID_THEMES = ['light', 'dark', 'system'];
export function isValidTheme(value) {
    return typeof value === 'string' && VALID_THEMES.includes(value);
}
// Pure — the only piece of this module worth unit testing directly.
export function resolveTheme(theme, prefersDark) {
    if (theme === 'system')
        return prefersDark ? 'dark' : 'light';
    return theme;
}
export function getStoredTheme() {
    if (typeof localStorage === 'undefined')
        return 'system';
    const raw = localStorage.getItem(STORAGE_KEY);
    return isValidTheme(raw) ? raw : 'system';
}
export function storeTheme(theme) {
    if (typeof localStorage === 'undefined')
        return;
    localStorage.setItem(STORAGE_KEY, theme);
}
export function systemPrefersDark() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : false;
}
// Toggles the `dark` class Tailwind's darkMode:'class' strategy + the CSS
// vars in index.css look for on <html>.
export function applyResolvedTheme(resolved) {
    if (typeof document === 'undefined')
        return;
    document.documentElement.classList.toggle('dark', resolved === 'dark');
}
