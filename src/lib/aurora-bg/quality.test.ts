import {describe, expect, it} from 'vitest'
import {QualityController} from './quality'

const feed = (q: QualityController, ms: number, frames: number) => {
	let result: number | undefined
	for (let i = 0; i < frames; i++) result = q.push(ms) ?? result
	return result
}

describe('QualityController', () => {
	const opts = {min: 0.3, max: 0.6, targetMs: 33.3, window: 10}

	it('на медленных кадрах снижает разрешение, но не ниже минимума', () => {
		const q = new QualityController(0.6, opts)
		expect(feed(q, 90, 10)).toBeCloseTo(0.492, 2)
		for (let i = 0; i < 20; i++) feed(q, 90, 10)
		expect(q.scale).toBe(0.3)
	})

	it('на быстрых кадрах не трогает масштаб, пока он на максимуме', () => {
		const q = new QualityController(0.6, opts)
		expect(feed(q, 16, 100)).toBeUndefined()
		expect(q.scale).toBe(0.6)
	})

	it('возвращает резкость осторожно: только после нескольких хороших окон подряд', () => {
		const q = new QualityController(0.6, opts)
		feed(q, 90, 10)
		const lowered = q.scale
		expect(lowered).toBeLessThan(0.6)
		expect(feed(q, 30, 30)).toBeUndefined()   // три хороших окна: ещё рано
		expect(feed(q, 30, 10)).toBeGreaterThan(lowered)   // четвёртое: можно
	})

	it('одно плохое окно сбрасывает счётчик хороших', () => {
		const q = new QualityController(0.6, opts)
		feed(q, 90, 10)
		feed(q, 30, 30)
		feed(q, 90, 10)
		const afterBad = q.scale
		expect(feed(q, 30, 30)).toBeUndefined()
		expect(q.scale).toBe(afterBad)
	})

	it('игнорирует длинные паузы (вкладка была в фоне)', () => {
		const q = new QualityController(0.6, opts)
		expect(feed(q, 5000, 50)).toBeUndefined()
		expect(q.scale).toBe(0.6)
	})
})
