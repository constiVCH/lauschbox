import { useColorScheme, type TextStyle } from 'react-native';

/**
 * Farben der Lauschbox: Tannengrün wie ein Kinderzimmer am Abend, hell ein klarer Himmel. Sonnengelb für alles,
 * was man antippt, dazu Buntstift-Farben (crayons) für die Tabs. Die Kiste in der Box-Ansicht bleibt koralle; das Logo (brand/logo.svg) zeigt sie tannengrün auf Himmel.
 * Gelb und die Buntstifte tragen dunkle Schrift (onAccent), nie weiße.
 */
const dark = {
  bg: '#14221D',
  surface: '#1D2F28',
  surfaceRaised: '#2A4037',
  fill: 'rgba(255,255,255,0.07)',
  fillStrong: 'rgba(255,255,255,0.13)',
  text: '#F6F1E4',
  textSecondary: 'rgba(246,241,228,0.68)',
  textTertiary: 'rgba(246,241,228,0.44)',
  accent: '#FFC53D',
  accentText: '#FFD46B',
  onAccent: '#14221D',
  boxBody: '#E8663D',
  boxShade: '#B04224',
  boxWell: '#0E1814',
  glow: '#FFC53D',
  success: '#5FD08B',
  warning: '#FF9F43',
  danger: '#FF6F61',
  learn: '#6EA8FF',
  material: 'rgba(20,34,29,0.78)',
  materialSolid: '#182A23',
  scrim: 'rgba(6,12,10,0.58)',
};

const light: typeof dark = {
  bg: '#EAF4FB',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  fill: 'rgba(24,42,56,0.06)',
  fillStrong: 'rgba(24,42,56,0.11)',
  text: '#182A38',
  textSecondary: 'rgba(24,42,56,0.68)',
  textTertiary: 'rgba(24,42,56,0.44)',
  accent: '#FFC53D',
  accentText: '#8A5B00',
  onAccent: '#182A38',
  boxBody: '#E8663D',
  boxShade: '#B04224',
  boxWell: '#182A38',
  glow: '#FFC53D',
  success: '#1E8E57',
  warning: '#C46A0A',
  danger: '#D33C2E',
  learn: '#2F74E0',
  material: 'rgba(234,244,251,0.82)',
  materialSolid: '#DCEBF5',
  scrim: 'rgba(24,42,56,0.35)',
};

export type Colors = typeof dark;

/** Buntstift-Farben: je Tab eine, kräftig genug für dunkle Schrift darauf. */
export const crayons = { coral: '#FF7A59', sky: '#3DA5FF', grass: '#3CC47C', sun: '#FFC531' } as const;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? light : dark;
}

export function useIsDark(): boolean {
  return useColorScheme() !== 'light';
}

/**
 * Schrift: Nunito, rund und freundlich, aber ruhig genug für Einstellungen. Jede Stärke ist eine eigene Datei
 * (Android wählt sonst keine Stärke); Txt setzt bei abweichendem fontWeight die passende Familie (fontFor).
 */
export const fonts = {
  '400': 'Nunito_400Regular',
  '500': 'Nunito_500Medium',
  '600': 'Nunito_600SemiBold',
  '700': 'Nunito_700Bold',
  '800': 'Nunito_800ExtraBold',
} as const;

export function fontFor(weight: TextStyle['fontWeight']): string {
  const w = weight === 'bold' ? '700' : weight === 'normal' || weight == null ? '400' : String(weight);
  return fonts[w as keyof typeof fonts] ?? (Number(w) > 700 ? fonts['800'] : fonts['400']);
}

/** Schriftskala. Große Titel etwas enger, kleine Schrift leicht weiter. */
export const type = {
  largeTitle: { fontFamily: fonts['800'], fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -0.4 },
  title: { fontFamily: fonts['800'], fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: -0.3 },
  title2: { fontFamily: fonts['700'], fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.2 },
  headline: { fontFamily: fonts['700'], fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: 0 },
  body: { fontFamily: fonts['500'], fontSize: 17, lineHeight: 24, fontWeight: '500', letterSpacing: 0 },
  callout: { fontFamily: fonts['500'], fontSize: 16, lineHeight: 22, fontWeight: '500', letterSpacing: 0 },
  subhead: { fontFamily: fonts['500'], fontSize: 15, lineHeight: 20, fontWeight: '500', letterSpacing: 0 },
  footnote: { fontFamily: fonts['500'], fontSize: 13, lineHeight: 18, fontWeight: '500', letterSpacing: 0.1 },
  caption: { fontFamily: fonts['600'], fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.2 },
  mono: { fontFamily: fonts['600'], fontSize: 15, lineHeight: 20, fontWeight: '600', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

/** Abstände im 4er-Raster. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 12, md: 18, lg: 26, pill: 999 } as const;

/**
 * Federn statt fester Dauer (Reanimated: duration = wahrgenommene Antwortzeit in ms).
 * Standard ohne Überschwingen; leichtes Nachfedern nur, wenn die Geste selbst Schwung hatte.
 */
export const springs = {
  press: { dampingRatio: 1, duration: 160 },
  ui: { dampingRatio: 1, duration: 380 },
  momentum: { dampingRatio: 0.8, duration: 420 },
} as const;

/** Farben, die ein Token haben kann. Sie erscheinen auch auf dem LED-Ring. */
export const tokenColors = [
  '#FF5A4E',
  '#FF8A3D',
  '#FFC23D',
  '#5BCB6E',
  '#2EC4B6',
  '#3DB8F5',
  '#4D7CFF',
  '#7B61FF',
  '#C263E8',
  '#FF5FA2',
];

export const tokenColorNames = ['Rot', 'Orange', 'Gelb', 'Grün', 'Türkis', 'Hellblau', 'Blau', 'Violett', 'Lila', 'Pink'];
