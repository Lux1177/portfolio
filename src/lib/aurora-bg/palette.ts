export type RGB = readonly [number, number, number]

/** Цвета шейдера в линейном диапазоне 0..1 (sRGB, как есть: фон мягкий, цветовая точность не критична). */
export interface Palette {
	base: RGB
	c0: RGB
	c1: RGB
	c2: RGB
	c3: RGB
	/** Светящиеся ленты и ореол у курсора. */
	glow: RGB
	/** Второй цвет лент: ленты плавно переходят от glow к glow2. */
	glow2: RGB
	/** Тонкие контурные линии. */
	line: RGB
	glowAmt: number
	lineAmt: number
	haloAmt: number
}

export const LIGHT: Palette = {
	base: [0.8, 0.85, 0.99],
	c0: [0.55, 0.62, 0.99],
	c1: [0.7, 0.55, 0.98],
	c2: [0.5, 0.85, 0.99],
	c3: [1, 0.68, 0.84],
	glow: [1, 1, 1],
	glow2: [1, 0.86, 0.68],
	line: [1, 1, 1],
	glowAmt: 0.85,
	lineAmt: 0.3,
	haloAmt: 0.55,
}

export const DARK: Palette = {
	base: [0.024, 0.027, 0.048],
	c0: [0.09, 0.1, 0.38],
	c1: [0.2, 0.1, 0.4],
	c2: [0.04, 0.3, 0.42],
	c3: [0.28, 0.07, 0.25],
	glow: [0.35, 0.85, 1],
	glow2: [0.72, 0.45, 1],
	line: [0.5, 0.55, 1],
	glowAmt: 0.88,
	lineAmt: 0.08,
	haloAmt: 0.22,
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/** Плавный переход между темами: 0 = светлая, 1 = тёмная. */
export function mixPalette(t: number): Palette {
	if (t <= 0) return LIGHT
	if (t >= 1) return DARK
	return {
		base: mixRgb(LIGHT.base, DARK.base, t),
		c0: mixRgb(LIGHT.c0, DARK.c0, t),
		c1: mixRgb(LIGHT.c1, DARK.c1, t),
		c2: mixRgb(LIGHT.c2, DARK.c2, t),
		c3: mixRgb(LIGHT.c3, DARK.c3, t),
		glow: mixRgb(LIGHT.glow, DARK.glow, t),
		glow2: mixRgb(LIGHT.glow2, DARK.glow2, t),
		line: mixRgb(LIGHT.line, DARK.line, t),
		glowAmt: lerp(LIGHT.glowAmt, DARK.glowAmt, t),
		lineAmt: lerp(LIGHT.lineAmt, DARK.lineAmt, t),
		haloAmt: lerp(LIGHT.haloAmt, DARK.haloAmt, t),
	}
}
