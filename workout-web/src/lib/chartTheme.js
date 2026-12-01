import { useThemeStore } from '../stores/themeStore';
const LIGHT = {
    grid: '#E8E7E2',
    tick: '#8A8A8A',
    tickStrong: '#111111',
    tooltipBg: '#FFFFFF',
    tooltipBorder: '#E8E7E2',
    tooltipText: '#111111',
    barMuted: '#DEDCD5',
};
const DARK = {
    grid: '#332F28',
    tick: '#A8A6A0',
    tickStrong: '#F5F3EF',
    tooltipBg: '#221F19',
    tooltipBorder: '#332F28',
    tooltipText: '#F5F3EF',
    barMuted: '#4A453C',
};
export function useChartTheme() {
    const resolvedTheme = useThemeStore((s) => s.resolvedTheme);
    return resolvedTheme === 'dark' ? DARK : LIGHT;
}
