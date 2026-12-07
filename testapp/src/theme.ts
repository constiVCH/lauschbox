import { useColorScheme, type TextStyle } from 'react-native';

/**
 * Farben der Lauschbox: Tannengrün wie ein Kinderzimmer am Abend, Sonnengelb für alles, was man antippt.
 * Die Kiste selbst bleibt koralle wie im Logo (brand/logo.svg). Dunkel ist der Normalfall (abends am Kinderbett);
 * hell ist warmes Papier statt Reinweiß. Gelb trägt dunkle Schrift (onAccent), nie weiße.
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
  bg: '#F7F2E7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  fill: 'rgba(20,34,29,0.06)',
  fillStrong: 'rgba(20,34,29,0.11)',
  text: '#14221D',
  textSecondary: 'rgba(20,34,29,0.68)',
  textTertiary: 'rgba(20,34,29,0.44)',
  accent: '#FFC53D',
  accentText: '#8A5B00',
  onAccent: '#14221D',
  boxBody: '#E8663D',
  boxShade: '#B04224',
  boxWell: '#14221D',
  glow: '#FFC53D',
  success: '#1E8E57',
  warning: '#C46A0A',
  danger: '#D33C2E',
  learn: '#2F74E0',
  material: 'rgba(247,242,231,0.82)',
  materialSolid: '#EFE8D8',
  scrim: 'rgba(20,34,29,0.35)',
};

export type Colors = typeof dark;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? light : dark;
}

export function useIsDark(): boolean {
  return useColorScheme() !== 'light';
}

/**
 * Schriftskala auf der Systemschrift. Tracking hängt von der Größe ab:
 * große Titel enger, kleine Schrift leicht weiter. Zeilenhöhe wird mit wachsender Größe relativ enger.
 */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.7 },
  title: { fontSize: 26, lineHeight: 31, fontWeight: '700', letterSpacing: -0.5 },
  title2: { fontSize: 21, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
  callout: { fontSize: 16, lineHeight: 22, fontWeight: '400', letterSpacing: 0 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: 0 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0.1 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.3 },
  mono: { fontSize: 15, lineHeight: 20, fontWeight: '500', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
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
