import {describe, expect, it} from 'vitest'
import {bottom, cellBox, collides, columnWidth, compact, moveItem, moveStep, MOTION, pixelToCell, travelDistance, travelDuration} from './engine'
import type {LayoutItem} from './types'

const item = (id: string, x: number, y: number, w: number, h: number): LayoutItem => ({id, x, y, w, h})
const hasOverlap = (layout: LayoutItem[]) => layout.some((a, i) => layout.slice(i + 1).some((b) => collides(a, b)))
const at = (layout: LayoutItem[], id: string) => layout.find((i) => i.id === id)!

/** Детерминированный генератор (mulberry32), чтобы «случайные» тесты были воспроизводимы. */
function rng(seed: number) {
	return () => {
		seed |= 0
		seed = (seed + 0x6d2b79f5) | 0
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

describe('collides', () => {
	it('находит пересечение и игнорирует касание краями', () => {
		expect(collides(item('a', 0, 0, 4, 2), item('b', 3, 1, 4, 2))).toBe(true)
		expect(collides(item('a', 0, 0, 4, 2), item('b', 4, 0, 4, 2))).toBe(false)
		expect(collides(item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2))).toBe(false)
	})

	it('карточка не пересекается сама с собой', () => {
		expect(collides(item('a', 0, 0, 4, 2), item('a', 0, 0, 4, 2))).toBe(false)
	})
})

describe('compact', () => {
	it('убирает пустоты, сохраняя порядок элементов', () => {
		const result = compact([item('a', 0, 5, 4, 2), item('b', 4, 9, 4, 2), item('c', 0, 12, 4, 2)])
		expect(result.map((i) => i.id)).toEqual(['a', 'b', 'c'])
		expect(result.map((i) => i.y)).toEqual([0, 0, 2])
	})

	it('разводит пересекающиеся карточки', () => {
		const result = compact([item('a', 0, 0, 4, 3), item('b', 2, 1, 4, 3)])
		expect(hasOverlap(result)).toBe(false)
	})

	it('идемпотентна и не изменяет вход', () => {
		const input = [item('a', 0, 3, 4, 2), item('b', 0, 8, 4, 2)]
		const snapshot = JSON.stringify(input)
		const once = compact(input)
		expect(JSON.stringify(input)).toBe(snapshot)
		expect(compact(once)).toEqual(once)
	})
})

describe('moveItem', () => {
	const stack = [item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2)]

	it('при перетаскивании вниз соседи «обмениваются» местами', () => {
		const result = moveItem(stack, 'a', 0, 2, 12)
		expect([at(result, 'a').y, at(result, 'b').y]).toEqual([2, 0])
	})

	it('при перетаскивании вверх соседи «обмениваются» местами', () => {
		const result = moveItem(stack, 'b', 0, 0, 12)
		expect([at(result, 'b').y, at(result, 'a').y]).toEqual([0, 2])
	})

	it('не даёт выйти за границы сетки', () => {
		const result = moveItem(stack, 'a', 99, -5, 12)
		expect(at(result, 'a').x).toBe(8)
		expect(at(result, 'a').y).toBeGreaterThanOrEqual(0)
		expect(moveItem(stack, 'a', -7, 0, 12).find((i) => i.id === 'a')!.x).toBe(0)
	})

	it('неизвестный id возвращает раскладку без изменений', () => {
		expect(moveItem(stack, 'zzz', 3, 3, 12)).toEqual(stack)
	})

	it('не изменяет входную раскладку', () => {
		const snapshot = JSON.stringify(stack)
		moveItem(stack, 'a', 4, 4, 12)
		expect(JSON.stringify(stack)).toBe(snapshot)
	})

	it('инварианты на 500 случайных перемещениях', () => {
		const rand = rng(20261024)
		const cols = 12

		for (let n = 0; n < 500; n++) {
			const count = 3 + Math.floor(rand() * 12)
			const raw: LayoutItem[] = Array.from({length: count}, (_, i) => {
				const w = 1 + Math.floor(rand() * 6)
				return item(`t${i}`, Math.floor(rand() * (cols - w + 1)), Math.floor(rand() * 12), w, 1 + Math.floor(rand() * 5))
			})
			const layout = compact(raw)
			const snapshot = JSON.stringify(layout)

			const id = `t${Math.floor(rand() * count)}`
			const x = Math.floor(rand() * 18) - 3
			const y = Math.floor(rand() * 24) - 3
			const result = moveItem(layout, id, x, y, cols)

			expect(JSON.stringify(layout)).toBe(snapshot)
			expect(result.map((i) => i.id)).toEqual(layout.map((i) => i.id))
			expect(hasOverlap(result)).toBe(false)
			expect(compact(result)).toEqual(result)
			expect(moveItem(layout, id, x, y, cols)).toEqual(result)
			for (const r of result) {
				const before = at(layout, r.id)
				expect([r.w, r.h]).toEqual([before.w, before.h])
				expect(r.x).toBeGreaterThanOrEqual(0)
				expect(r.x + r.w).toBeLessThanOrEqual(cols)
				expect(r.y).toBeGreaterThanOrEqual(0)
			}
		}
	})
})

describe('moveStep (клавиатура)', () => {
	const layout = compact([item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 2), item('c', 4, 0, 4, 4)])

	it('сдвигает карточку, даже если шаг в 1 ячейку откатывается уплотнением', () => {
		// Сдвиг 'a' на 1 ряд вниз после уплотнения ничего не меняет, но moveStep доводит шаг до видимого результата
		expect(moveItem(layout, 'a', 0, 1, 12)).toEqual(layout)
		const result = moveStep(layout, 'a', 0, 1, 12)
		expect(result).not.toEqual(layout)
		expect(at(result, 'a').y).toBeGreaterThan(at(layout, 'a').y)
	})

	it('на краю сетки возвращает прежнюю раскладку', () => {
		expect(moveStep(layout, 'a', -1, 0, 12)).toEqual(layout)
		expect(moveStep(layout, 'a', 0, -1, 12)).toEqual(layout)
	})

	it('результат без пересечений и не изменяет вход', () => {
		const snapshot = JSON.stringify(layout)
		for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
			const result = moveStep(layout, 'b', dx, dy, 12)
			expect(hasOverlap(result)).toBe(false)
		}
		expect(JSON.stringify(layout)).toBe(snapshot)
	})
})

describe('пиксели и ячейки', () => {
	const metrics = {cols: 12, gap: 15, padding: 15, rowHeight: 27, width: 1224}

	it('ширина колонки совпадает с измеренной в браузере (85.75px)', () => {
		expect(columnWidth(metrics)).toBe(85.75)
	})

	it('переводит координаты в ячейки и округляет к ближайшей', () => {
		expect(pixelToCell(15, 15, metrics)).toEqual({x: 0, y: 0})
		expect(pixelToCell(15 + 5 * (85.75 + 15), 15 + 3 * (27 + 15), metrics)).toEqual({x: 5, y: 3})
		expect(pixelToCell(15 + 5 * 100.75 + 49, 15, metrics).x).toBe(5)
		expect(pixelToCell(15 + 5 * 100.75 + 51, 15, metrics).x).toBe(6)
	})

	it('bottom считает высоту раскладки в рядах', () => {
		expect(bottom([item('a', 0, 0, 4, 2), item('b', 0, 2, 4, 5)])).toBe(7)
		expect(bottom([])).toBe(0)
	})
})

describe('время анимации по расстоянию', () => {
	const metrics = {cols: 12, gap: 15, padding: 15, rowHeight: 27, width: 1224}

	it('cellBox совпадает с измеренной в браузере геометрией', () => {
		// карточка 1 на desktop: x=0, y=0, w=5, h=8 -> 489x321 при отступе 15 (значения из Chrome)
		const box = cellBox(item('a', 0, 0, 5, 8), metrics)
		expect([box.left, box.top]).toEqual([15, 15])
		expect(Math.round(box.width)).toBe(489)
		expect(box.height).toBe(321)
	})

	it('путь: сдвиг, изменение размера или большее из двух', () => {
		const a = {left: 0, top: 0, width: 100, height: 100}
		expect(travelDistance(a, {left: 30, top: 40, width: 100, height: 100})).toBe(50)
		expect(travelDistance(a, {left: 0, top: 0, width: 160, height: 180})).toBe(100)
		expect(travelDistance(a, a)).toBe(0)
	})

	it('нет пути — нет анимации', () => {
		expect(travelDuration(0, MOTION)).toBe(0)
		expect(travelDuration(0.2, MOTION)).toBe(0)
	})

	it('дальние карточки летят дольше ближних (время не убывает с расстоянием)', () => {
		let prev = 0
		for (let d = 1; d <= 6000; d += 37) {
			const t = travelDuration(d, MOTION)
			expect(t).toBeGreaterThanOrEqual(prev)
			prev = t
		}
		expect(travelDuration(2000, MOTION)).toBeGreaterThan(travelDuration(500, MOTION))
	})

	it('между границами скорость постоянна, за границами время ограничено', () => {
		const speed = (d: number) => d / travelDuration(d, MOTION)
		expect(speed(900)).toBeCloseTo(speed(1500), 1)
		expect(travelDuration(5, MOTION)).toBe(MOTION.minMs)
		expect(travelDuration(99999, MOTION)).toBe(MOTION.maxMs)
	})

	it('один пресет на всё: вкладки и перетаскивание не могут разойтись по скорости', () => {
		expect(MOTION.pxPerMs).toBeGreaterThan(0)
		expect(MOTION.minMs).toBeLessThan(MOTION.maxMs)
	})
})
