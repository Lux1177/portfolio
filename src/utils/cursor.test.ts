import {describe, expect, it} from 'vitest'
import {classifyTarget, DRAGGABLE_SELECTOR, follow, INTERACTIVE_SELECTOR, isSettled} from './cursor'

describe('follow', () => {
	it('приближается к цели и не перелетает', () => {
		let v = 0
		for (let i = 0; i < 50; i++) {
			const next = follow(v, 100, 16, 110)
			expect(next).toBeGreaterThanOrEqual(v)
			expect(next).toBeLessThanOrEqual(100)
			v = next
		}
		expect(v).toBeGreaterThan(99)
	})

	it('не зависит от частоты кадров: два шага dt/2 = один шаг dt', () => {
		const once = follow(0, 100, 32, 110)
		const twice = follow(follow(0, 100, 16, 110), 100, 16, 110)
		expect(twice).toBeCloseTo(once, 9)
	})

	it('tau <= 0 отключает сглаживание, dt = 0 не двигает', () => {
		expect(follow(5, 77, 16, 0)).toBe(77)
		expect(follow(5, 77, 0, 110)).toBe(5)
	})

	it('isSettled срабатывает у цели', () => {
		expect(isSettled(100, 100.1)).toBe(true)
		expect(isSettled(100, 101)).toBe(false)
	})
})

describe('classifyTarget', () => {
	const target = (matches: string[]) => ({closest: (sel: string) => (matches.includes(sel) ? {} : null)})

	it('перетаскивание важнее всего', () => {
		expect(classifyTarget(target([INTERACTIVE_SELECTOR]), true)).toBe('drag')
		expect(classifyTarget(null, true)).toBe('drag')
	})

	it('ссылка важнее карточки: внутри перетаскиваемой карточки ссылка остаётся ссылкой', () => {
		expect(classifyTarget(target([INTERACTIVE_SELECTOR, DRAGGABLE_SELECTOR]), false)).toBe('link')
	})

	it('перетаскиваемая карточка, обычная область и пустая цель', () => {
		expect(classifyTarget(target([DRAGGABLE_SELECTOR]), false)).toBe('grab')
		expect(classifyTarget(target([]), false)).toBe('default')
		expect(classifyTarget(null, false)).toBe('default')
	})
})
