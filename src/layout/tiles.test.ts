import {describe, expect, it} from 'vitest'
import {compact, collides, rectToItem} from '@/lib/drag-grid/engine'
import {GRID_OPTIONS} from './config'
import {tiles} from './tiles'

const TABS = ['all', 'about', 'work']

/** Защита от опечаток при ручном редактировании tiles.ts. */
describe('таблица раскладок', () => {
	it('id уникальны', () => {
		expect(new Set(tiles.map((t) => t.id)).size).toBe(tiles.length)
	})

	for (const bp of GRID_OPTIONS.breakpoints) {
		for (const tab of TABS) {
			describe(`${bp.name} / ${tab}`, () => {
				const items = tiles.map((t) => rectToItem(t.id, t.layouts[bp.name][tab]))

				it('заданы для всех карточек', () => {
					expect(items.every((i) => i.w > 0 && i.h > 0)).toBe(true)
				})

				it('умещаются в колонки и не пересекаются', () => {
					for (const i of items) {
						expect(i.x).toBeGreaterThanOrEqual(0)
						expect(i.x + i.w).toBeLessThanOrEqual(GRID_OPTIONS.cols)
					}
					expect(items.some((a) => items.some((b) => collides(a, b)))).toBe(false)
				})

				it('уже уплотнены (иначе SSR-кадр отличался бы от кадра после hydration)', () => {
					expect(compact(items)).toEqual(items)
				})
			})
		}
	}
})
