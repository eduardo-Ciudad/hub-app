export const fontFamily = {
  display: 'Newsreader_600SemiBold',
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodyStrong: 'Figtree_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.display, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: fontFamily.display, fontSize: 22, lineHeight: 28 },
  headline: { fontFamily: fontFamily.bodyMedium, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bodyStrong, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18 },
  timer: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 56,
    lineHeight: 60,
    fontVariant: ['tabular-nums'] as const,
  },
  balance: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 32,
    lineHeight: 38,
    fontVariant: ['tabular-nums'] as const,
  },
  money: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 16,
    lineHeight: 24,
    fontVariant: ['tabular-nums'] as const,
  },
} as const;
export type TextVariant = keyof typeof typography;
