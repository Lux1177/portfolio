<script lang="ts" setup>
/**
 * Кастомный курсор: то же световое «облако», что появляется на карточках, плюс точка-указатель.
 * Облако плавно догоняет мышь, точка стоит ровно под ней (точность не страдает).
 * Состояния: над ссылкой точка становится кольцом, над перетаскиваемой карточкой облако чуть растёт,
 * во время перетаскивания собирается, при нажатии сжимается.
 *
 * Только для мыши/трекпада: на тач-экранах курсора нет и системный остаётся. Не создаёт нагрузки в покое:
 * один rAF-цикл работает, пока облако догоняет указатель, и двигается только через transform.
 */
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {classifyTarget, type CursorState, follow, isSettled} from '@/utils/cursor'

const enabled = ref(false)
const visible = ref(false)
const pressed = ref(false)
const state = ref<CursorState>('default')
const cloud = ref<HTMLElement | null>(null)
const dot = ref<HTMLElement | null>(null)

const FOLLOW_MS = 110
let teardown: Array<() => void> = []

onMounted(() => {
	const html = document.documentElement
	const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

	let tx = 0
	let ty = 0
	let cx = 0
	let cy = 0
	let seen = false
	let frame = 0
	let last = 0

	const placeDot = () => dot.value && (dot.value.style.transform = `translate3d(${tx}px, ${ty}px, 0)`)
	const placeCloud = () => cloud.value && (cloud.value.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`)

	const step = (now: number) => {
		const dt = Math.min(64, now - last)
		last = now
		const tau = reducedMotion.matches ? 0 : FOLLOW_MS
		cx = follow(cx, tx, dt, tau)
		cy = follow(cy, ty, dt, tau)
		placeCloud()
		frame = isSettled(cx, tx) && isSettled(cy, ty) ? 0 : requestAnimationFrame(step)
	}

	const kick = () => {
		if (frame) return
		last = performance.now()
		frame = requestAnimationFrame(step)
	}

	const onMove = (e: PointerEvent) => {
		if (e.pointerType === 'touch') {
			visible.value = false
			return
		}
		tx = e.clientX
		ty = e.clientY
		if (!seen) {
			// первое появление: без «перелёта» из угла экрана
			cx = tx
			cy = ty
			seen = true
			placeCloud()
		}
		visible.value = true
		placeDot()
		state.value = classifyTarget(e.target as Element | null, document.querySelector('.dg-dragging') !== null)
		kick()
	}
	const onDown = (e: PointerEvent) => {
		if (e.button === 0) pressed.value = true
	}
	const onUp = (e: PointerEvent) => {
		pressed.value = false
		// Перетаскивание только что закончилось: пересчитываем сразу, а не при следующем движении мыши
		if (e.pointerType !== 'touch') state.value = classifyTarget(e.target as Element | null, false)
	}
	const hide = () => {
		visible.value = false
		pressed.value = false
	}

	const apply = () => {
		enabled.value = pointerQuery.matches
		html.classList.toggle('has-custom-cursor', pointerQuery.matches)
		if (!pointerQuery.matches) hide()
	}

	window.addEventListener('pointermove', onMove, {passive: true})
	window.addEventListener('pointerdown', onDown, {passive: true})
	window.addEventListener('pointerup', onUp, {passive: true})
	window.addEventListener('pointercancel', onUp, {passive: true})
	window.addEventListener('blur', hide)
	html.addEventListener('pointerleave', hide)
	pointerQuery.addEventListener('change', apply)
	apply()

	teardown = [
		() => cancelAnimationFrame(frame),
		() => window.removeEventListener('pointermove', onMove),
		() => window.removeEventListener('pointerdown', onDown),
		() => window.removeEventListener('pointerup', onUp),
		() => window.removeEventListener('pointercancel', onUp),
		() => window.removeEventListener('blur', hide),
		() => html.removeEventListener('pointerleave', hide),
		() => pointerQuery.removeEventListener('change', apply),
		() => html.classList.remove('has-custom-cursor'),
	]
})

onBeforeUnmount(() => {
	teardown.forEach((fn) => fn())
	teardown = []
})
</script>

<template>
	<!-- data-theme-live: во время смены темы курсор рисуется «живым», а не застывшим кадром старого снимка -->
	<div v-if="enabled" :class="['cursor', `is-${state}`, {'is-visible': visible, 'is-pressed': pressed}]"
	     aria-hidden="true" data-theme-live="cursor">
		<div ref="cloud" class="cursor-pos">
			<div class="cursor-cloud"/>
		</div>
		<div ref="dot" class="cursor-pos">
			<div class="cursor-dot"/>
		</div>
	</div>
</template>

<style>
.cursor {
	--cloud-scale: 1;
	--dot-scale: 0.23;
	position: fixed;
	inset: 0;
	z-index: 2147483000;
	pointer-events: none;
	opacity: 0;
	transition: opacity 0.25s ease;
}

.cursor.is-visible {
	opacity: 1;
}

.cursor-pos {
	position: absolute;
	top: 0;
	left: 0;
	will-change: transform;
}

/* Облако: те же светлое ядро и цветной ореол (токены --card-spot*), что у подсветки карточек */
.cursor-cloud {
	position: relative;
	width: 170px;
	height: 170px;
	margin: -85px 0 0 -85px;
	border-radius: 50%;
	opacity: var(--cursor-cloud-opacity, 0.5);
	background: radial-gradient(circle at center, var(--card-spot), transparent 62%);
	transform: scale(calc(var(--cloud-scale) * var(--press, 1)));
	transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.cursor-cloud::before {
	content: '';
	position: absolute;
	inset: -85px;
	border-radius: 50%;
	background: radial-gradient(circle at center, var(--card-spot-tint), transparent 70%);
}

/* Точка-указатель: стоит строго под курсором; над ссылкой превращается в кольцо */
.cursor-dot {
	box-sizing: border-box;
	width: 30px;
	height: 30px;
	margin: -15px 0 0 -15px;
	border-radius: 50%;
	border: 1.5px solid var(--cursor-dot);
	background: var(--cursor-dot);
	transform: scale(var(--dot-scale));
	transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s ease;
}

.cursor.is-pressed {
	--press: 0.86;
}

.cursor.is-link {
	--cloud-scale: 1.35;
	--dot-scale: 1;
}

.cursor.is-link .cursor-dot {
	background: transparent;
}

.cursor.is-grab {
	--cloud-scale: 1.12;
	--dot-scale: 0.4;
}

.cursor.is-drag {
	--cloud-scale: 0.8;
	--dot-scale: 0.62;
}

.cursor.is-drag .cursor-dot {
	background: transparent;
}

@media (prefers-reduced-motion: reduce) {
	.cursor,
	.cursor-cloud,
	.cursor-dot {
		transition: none;
	}
}
</style>
