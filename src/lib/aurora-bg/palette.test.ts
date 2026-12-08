import {describe, expect, it} from 'vitest'
import {DARK, LIGHT, mixPalette} from './palette'

describe('mixPalette', () => {
	it('крайние значения возвращают чистые палитры', () => {
		expect(mixPalette(0)).toBe(LIGHT)
		expect(mixPalette(1)).toBe(DARK)
		expect(mixPalette(-3)).toBe(LIGHT)
		expect(mixPalette(7)).toBe(DARK)
	})

	it('середина лежит между темами по каждому каналу', () => {
		const mid = mixPalette(0.5)
		for (const i of [0, 1, 2] as const) expect(mid.base[i]).toBeCloseTo((LIGHT.base[i] + DARK.base[i]) / 2, 6)
		expect(mid.glowAmt).toBeCloseTo((LIGHT.glowAmt + DARK.glowAmt) / 2, 6)
	})

	it('все цвета в диапазоне 0..1', () => {
		for (const palette of [LIGHT, DARK, mixPalette(0.3)]) {
			for (const key of ['base', 'c0', 'c1', 'c2', 'c3', 'glow', 'glow2', 'line'] as const) {
				palette[key].forEach((v) => expect(v >= 0 && v <= 1).toBe(true))
			}
		}
	})

	it('светлая база заметно ярче тёмной (стеклянные карточки читаются на обоих фонах)', () => {
		const lum = (c: typeof LIGHT.base) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
		expect(lum(DARK.base)).toBeLessThan(0.1)
		expect(lum(LIGHT.base)).toBeGreaterThan(0.7)
		expect(lum(LIGHT.base) - lum(DARK.base)).toBeGreaterThan(0.6)
	})
})
