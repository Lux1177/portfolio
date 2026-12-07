import {describe, expect, it} from 'vitest'
import {coverRadius, progressAtTime, revealDuration, timeAtProgress} from './theme'

describe('theme reveal geometry', () => {
	it('covers the farthest corner of the viewport', () => {
		expect(coverRadius({x: 0, y: 0}, 300, 400)).toBe(500)
		expect(coverRadius({x: 300, y: 400}, 300, 400)).toBe(500)
		expect(coverRadius({x: 150, y: 200}, 300, 400)).toBe(250)
	})

	it('keeps duration within 650–900 ms', () => {
		expect(revealDuration(0)).toBe(650)
		expect(revealDuration(400)).toBe(650)
		expect(revealDuration(1000)).toBe(740)
		expect(revealDuration(5000)).toBe(900)
	})
})

describe('reveal easing', () => {
	it('starts and ends at the bounds', () => {
		expect(progressAtTime(0)).toBeCloseTo(0, 5)
		expect(progressAtTime(1)).toBeCloseTo(1, 5)
	})

	it('responds immediately: the circle is visible within the first 5% of the time', () => {
		expect(progressAtTime(0.05)).toBeGreaterThan(0.08)
	})

	it('is monotonic and invertible', () => {
		let prev = 0
		for (let t = 0.05; t <= 1; t += 0.05) {
			const p = progressAtTime(t)
			expect(p).toBeGreaterThanOrEqual(prev)
			expect(timeAtProgress(p)).toBeCloseTo(t, 3)
			prev = p
		}
	})
})
