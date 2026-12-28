import { I18nManager, StyleSheet, useColorScheme } from 'react-native';
import { useApp } from '@/state/app-state';
import { type Colors, brand, dark, light } from './theme';

/** Titles are set in the brand's typefaces; everything else in the phone's own. */
const TITLES = { latin: 'Archivo_800ExtraBold', arabic: 'Cairo_800ExtraBold' };

function createStyles(colors: Colors, arabic: boolean) {
  const title = {
    fontFamily: arabic ? TITLES.arabic : TITLES.latin,
    color: colors.ink,
    textAlign: 'left',
    // Android adds room for accents that Cairo already has.
    includeFontPadding: false,
  } as const;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.ground },
    /** The width and the sides come from `useLayout`. */
    page: { width: '100%', alignSelf: 'center', paddingVertical: 16, gap: 14, flexGrow: 1 },
    cardRow: { gap: 14 },
    cell: { flex: 1 },
    strip: { marginHorizontal: -16, flexGrow: 0 },
    stripContent: { gap: 8, paddingHorizontal: 16 },
    center: { alignItems: 'center', justifyContent: 'center' },
    row: { flexDirection: 'row', alignItems: 'center' },
    between: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    button: {
      flexDirection: 'row',
      gap: 8,
      borderRadius: 14,
      borderCurve: 'continuous',
      minHeight: 50,
      paddingHorizontal: 18,
      paddingVertical: 8,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    buttonText: { fontWeight: '600', fontSize: 16, flexShrink: 1, textAlign: 'center' },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderCurve: 'continuous',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      overflow: 'hidden',
    },
    section: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderCurve: 'continuous',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      padding: 16,
      gap: 12,
    },
    notice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      borderRadius: 14,
      borderCurve: 'continuous',
      padding: 12,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      minHeight: 40,
      paddingHorizontal: 15,
      overflow: 'hidden',
    },
    tag: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.ink,
      textAlign: 'left',
      marginBottom: 6,
    },
    eyebrow: { color: colors.pitch, fontSize: 13, fontWeight: '700', textAlign: 'left' },
    h1: { ...title, fontSize: 26, lineHeight: arabic ? 42 : 32 },
    h2: { ...title, fontSize: 19, lineHeight: arabic ? 32 : 24 },
    h3: { fontSize: 17, fontWeight: '600', color: colors.ink, textAlign: 'left' },
    number: { ...title, fontSize: 24, lineHeight: 32, textAlign: 'center' },
    body: { fontSize: 16, color: colors.ink, lineHeight: 23, textAlign: 'left' },
    muted: { fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'left' },
    input: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.line,
      paddingHorizontal: 14,
      minHeight: 50,
      fontSize: 16,
      color: colors.ink,
    },
    /** Stays at the bottom of the screen, above the home indicator. */
    bar: {
      paddingTop: 12,
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.line,
    },
    barContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      width: '100%',
      alignSelf: 'center',
    },
  });
}

const theme = (colors: Colors, isDark: boolean) => ({
  colors,
  isDark,
  latin: createStyles(colors, false),
  arabic: createStyles(colors, true),
});
const themes = { light: theme(light, false), dark: theme(dark, true) };

/** Colours and shared styles that follow the phone's light or dark setting and the language. */
export function useUi() {
  const { locale } = useApp();
  const { colors, isDark, latin, arabic } = themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return {
    colors,
    isDark,
    brand,
    styles: locale === 'ar' ? arabic : latin,
    rtl: I18nManager.isRTL,
  };
}
