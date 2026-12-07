import {describe, expect, it} from 'vitest'
import {createSSRApp, defineComponent, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import DragGrid from './DragGrid.vue'
import type {GridOptions, TileDef} from './types'

const options: GridOptions = {
	cols: 12, gap: 15, padding: 15,
	breakpoints: [{name: 'mobile', minWidth: 0, rowHeight: 30, draggable: false}, {name: 'desktop', minWidth: 1200, rowHeight: 27}],
}
const Card = defineComponent({render: () => h('p', 'card')})
const tiles: TileDef[] = [
	{id: 'one', component: Card, layouts: {mobile: {all: [0, 0, 12, 2], work: [0, 2, 12, 2]}, desktop: {all: [0, 0, 6, 3], work: [6, 0, 6, 3]}}},
	{id: 'two', component: Card, layouts: {mobile: {all: [0, 2, 12, 2], work: [0, 0, 12, 2]}, desktop: {all: [6, 0, 6, 3], work: [0, 0, 6, 3]}}},
]

const render = (tab: string) => renderToString(createSSRApp({
	render: () => h(DragGrid, {tiles, tab, options}, {default: ({tile}: {tile: TileDef}) => h(tile.component)}),
}))

describe('DragGrid: серверный рендер', () => {
	it('рендерится в Node без window/document и содержит раскладку в разметке', async () => {
		expect(typeof window).toBe('undefined')
		const html = await render('all')
		expect(html).toContain('class="dg"')
		expect((html.match(/class="dg-item/g) ?? []).length).toBe(2)
		expect(html).toContain('--x1:0')
		expect(html).toContain('--w1:6')
		expect(html).toContain('--rows0:4')
	})

	it('генерирует media-запросы из конфига брейкпоинтов', async () => {
		const html = await render('all')
		expect(html).toContain('@media (min-width:1200px)')
		expect(html).not.toContain('@media (min-width:0px)')
		expect(html).toContain('--rowh:27px')
	})

	it('вкладка меняет координаты в разметке', async () => {
		const all = await render('all')
		const work = await render('work')
		expect(all).not.toBe(work)
		expect(work).toContain('--x1:6')
	})

	it('до монтирования перетаскивание выключено (нет hydration-расхождений)', async () => {
		const html = await render('all')
		expect(html).not.toContain('data-draggable')
		expect(html).not.toContain('tabindex')
	})
})
