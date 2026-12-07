import type {Ref} from 'vue'

/**
 * «Прожектор»: пишет положение курсора внутри элемента в CSS-переменные --sx / --sy.
 * Подсветку и светящуюся рамку рисует CSS; в покое никаких анимаций нет, при движении мыши
 * работает только один rAF-кадр на элемент под курсором.
 */
export function useSpotlight(el: Ref<HTMLElement | null>) {
	let frame = 0
	let last: PointerEvent | null = null

	const apply = () => {
		frame = 0
		const node = el.value
		if (!node || !last) return
		const rect = node.getBoundingClientRect()
		node.style.setProperty('--sx', `${(last.clientX - rect.left).toFixed(1)}px`)
		node.style.setProperty('--sy', `${(last.clientY - rect.top).toFixed(1)}px`)
	}

	function onPointerMove(e: PointerEvent) {
		if (e.pointerType === 'touch') return
		last = e
		if (!frame) frame = requestAnimationFrame(apply)
	}

	function dispose() {
		cancelAnimationFrame(frame)
		frame = 0
	}

	return {onPointerMove, dispose}
}
