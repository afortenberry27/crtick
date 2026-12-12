// Design tokens ported from the Figma file "crtick", page "1 · Design system".
// Swiss foundation (grid, Inter Black, flat colour) + sticker layer (Shrikhand, Bungee, hard shadows).

export const palette = {
  ink: '#111010',
  cream: '#F3ECDC',
  paper: '#FFFFFF',
  red: '#E2231A',
  mustard: '#F4B41A',
  pink: '#F59BB9',
  stone: '#E3DACA',
  grey: '#77716A',
  teal: '#1F8A84',
} as const;

export const color = {
  surface: { canvas: palette.cream, card: palette.paper, inverse: palette.ink, muted: palette.stone },
  text: { primary: palette.ink, inverse: palette.cream, muted: palette.grey, accent: palette.red },
  accent: { red: palette.red, mustard: palette.mustard, pink: palette.pink, teal: palette.teal },
  border: { strong: palette.ink, subtle: palette.stone },
} as const;

export const space = { 4: 4, 8: 8, 12: 12, 16: 16, 24: 24, 32: 32, 48: 48 } as const;

export const grid = { margin: 16, gutter: 8, columns: 6 } as const;

export const stroke = { sticker: 3, rule: 2 } as const;

export const radius = { none: 0, pill: 999 } as const;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_700Bold',
  black: 'Inter_900Black',
  script: 'Shrikhand_400Regular',
  badge: 'Bungee_400Regular',
} as const;

/** Figma gives line height and letter spacing in percent of the font size; RN wants points. */
const t = (fontFamily: string, size: number, lineHeightPct: number, trackingPct: number) => ({
  fontFamily,
  fontSize: size,
  lineHeight: Math.round((size * lineHeightPct) / 100),
  letterSpacing: (size * trackingPct) / 100,
});

export const type = {
  displayXL: t(font.black, 128, 82, -6),
  displayL: t(font.black, 72, 86, -5),
  displayM: t(font.black, 44, 90, -4),
  heading: t(font.bold, 22, 110, -2),
  body: t(font.medium, 15, 135, -1),
  bodySmall: t(font.regular, 13, 135, 0),
  label: { ...t(font.bold, 11, 120, 8), textTransform: 'uppercase' as const },
  numeral: t(font.black, 30, 100, -4),
  stickerScript: t(font.script, 32, 100, 0),
  stickerBadge: { ...t(font.badge, 14, 100, 2), textTransform: 'uppercase' as const },
};

/** "Sticker/Hard shadow" effect style: 4,4 offset, no blur, ink. */
export const hardShadow = (offset = 4) => ({
  shadowColor: palette.ink,
  shadowOffset: { width: offset, height: offset },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 0,
});

export const motion = {
  fast: 140,
  base: 240,
  slow: 420,
  stagger: 60,
} as const;
