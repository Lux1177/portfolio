import {onBeforeUnmount, onMounted, ref, type Ref} from 'vue'
import type {BreakpointDef} from './types'

/**
 * Активный брейкпоинт по ширине окна (те же min-width, что и в сгенерированном CSS).
 * На сервере и до монтирования возвращает последний (самый широкий): на отрисовку это
 * не влияет, раскладку выбирает CSS, значение нужно только логике перетаскивания.
 */
export function useActiveBreakpoint(breakpoints: readonly [BreakpointDef, ...BreakpointDef[]]): Ref<string> {
	const active = ref((breakpoints.at(-1) ?? breakpoints[0]).name)
	let queries: MediaQueryList[] = []

	const update = () => {
		let name = breakpoints[0].name
		breakpoints.forEach((bp, i) => {
			if (queries[i]?.matches) name = bp.name
		})
		active.value = name
	}

	onMounted(() => {
		queries = breakpoints.map((bp) => window.matchMedia(`(min-width: ${bp.minWidth}px)`))
		queries.forEach((q) => q.addEventListener('change', update))
		update()
	})

	onBeforeUnmount(() => queries.forEach((q) => q.removeEventListener('change', update)))

	return active
}
