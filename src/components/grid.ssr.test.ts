import {describe, expect, it} from 'vitest'
import {createSSRApp, defineComponent, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import Grid from './grid.vue'

/** Рендер настоящей сетки со всеми 17 карточками на сервере: проверка, что приложение готово к SSG/SSR. */
describe('Grid (все карточки) на сервере', () => {
	it('рендерится в Node без window/document и без ошибок', async () => {
		expect(typeof window).toBe('undefined')
		const errors: unknown[] = []
		const app = createSSRApp({render: () => h(Grid, {tab: 'all', draggable: true})})
		// Plain Vue SSR does not install Nuxt's global components.
		app.component('NuxtImg', { render: () => h('img') })
		app.component('NuxtLink', defineComponent({ setup: (_, {slots}) => () => h('a', slots.default?.()) }))
		app.config.errorHandler = (e) => errors.push(e)

		const html = await renderToString(app)

		expect(errors).toEqual([])
		expect((html.match(/class="dg-item/g) ?? []).length).toBe(17)
		expect(html).toContain('<h1')
		expect(html).toContain('Umarjon Alimdjanov')
		expect(html).toContain('--x2:')
		expect(html).toContain('@media (min-width:1200px)')
	})
})
