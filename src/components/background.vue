<script lang="ts" setup>
/**
 * Фон страницы. Слои снизу вверх:
 *  1. mesh: статичный CSS-градиент (его видно, пока шейдер не стартовал, и без WebGL2);
 *  2. canvas: живое поле «аврора» на шейдере (src/lib/aurora-bg), реагирует на курсор и скролл;
 *  3. grid: точечная сетка, ярче вокруг курсора;
 *  4. grain: зерно плёнки против «пластикового» вида градиентов;
 *  5. vignette: затемнение к краям.
 *
 * Деградация: нет WebGL2 → остаётся mesh; prefers-reduced-motion или saveData → один статичный кадр;
 * вкладка в фоне → рендер на паузе; слабое железо → шейдер сам снижает разрешение.
 */
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {AuroraRenderer, STILL_TIME} from '@/lib/aurora-bg'

type GlState = 'fallback' | 'live' | 'still'

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const state = ref<GlState>('fallback')

let renderer: AuroraRenderer | null = null
let teardown: Array<() => void> = []

onMounted(() => {
	const el = canvas.value
	const host = root.value
	if (!el || !host) return

	const html = document.documentElement
	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
	const coarsePointer = window.matchMedia('(pointer: coarse)')
	const saveData = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData === true

	const created = AuroraRenderer.create(el, {
		baseScale: coarsePointer.matches ? 0.4 : 0.45,
		drift: coarsePointer.matches,
		onContextLost: () => (state.value = 'fallback'),
		onContextRestored: () => applyMotionPreference(),
	})
	if (!created) return // остаётся CSS-версия
	const gl: AuroraRenderer = created
	renderer = gl

	const redraw = () => (state.value === 'still' ? gl.renderNow(STILL_TIME) : gl.renderNow())

	function applyMotionPreference() {
		gl.resize()
		gl.setDark(html.classList.contains('dark'))
		if (reducedMotion.matches || saveData) {
			gl.stop()
			state.value = 'still'
			redraw()
		} else {
			state.value = 'live'
			gl.start()
		}
	}

	let dark = html.classList.contains('dark')
	const themeObserver = new MutationObserver(() => {
		const next = html.classList.contains('dark')
		if (next === dark) return
		dark = next
		gl.setDark(dark, state.value === 'live' && !document.hidden)
		if (state.value === 'still') redraw()
	})
	themeObserver.observe(html, {attributes: true, attributeFilter: ['class']})

	// --- Размер
	const resizeObserver = new ResizeObserver(() => {
		gl.resize()
		if (state.value === 'still') redraw()
	})
	resizeObserver.observe(el)

	// --- Курсор: сглаженное движение управляет и шейдером, и CSS-прожектором сетки
	const pointer = {x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0, seen: false}
	let pointerFrame = 0
	let pointerLast = 0

	const applyPointer = () => {
		host.style.setProperty('--mx', `${pointer.x.toFixed(1)}px`)
		host.style.setProperty('--my', `${pointer.y.toFixed(1)}px`)
		host.style.setProperty('--spot', pointer.on.toFixed(3))
		gl.setPointer(pointer.x / window.innerWidth, 1 - pointer.y / window.innerHeight, pointer.on)
	}

	const stepPointer = (now: number) => {
		const dt = Math.min(64, now - pointerLast)
		pointerLast = now
		const follow = 1 - Math.exp(-dt / 130)
		pointer.x += (pointer.tx - pointer.x) * follow
		pointer.y += (pointer.ty - pointer.y) * follow
		pointer.on += (pointer.ton - pointer.on) * (1 - Math.exp(-dt / 260))
		applyPointer()

		const settled = Math.abs(pointer.tx - pointer.x) < 0.3 && Math.abs(pointer.ty - pointer.y) < 0.3 && Math.abs(pointer.ton - pointer.on) < 0.01
		pointerFrame = settled ? 0 : requestAnimationFrame(stepPointer)
	}

	const kickPointer = () => {
		if (pointerFrame) return
		pointerLast = performance.now()
		pointerFrame = requestAnimationFrame(stepPointer)
	}

	const onPointerMove = (e: PointerEvent) => {
		if (state.value !== 'live' || e.pointerType === 'touch') return
		pointer.tx = e.clientX
		pointer.ty = e.clientY
		pointer.ton = 1
		if (!pointer.seen) {
			pointer.x = e.clientX
			pointer.y = e.clientY
			pointer.seen = true
		}
		kickPointer()
	}
	const onPointerLeave = () => {
		pointer.ton = 0
		kickPointer()
	}
	const onScroll = () => gl.setScroll(window.scrollY)
	const onVisibility = () => {
		if (state.value !== 'live') return
		document.hidden ? gl.stop() : gl.start()
	}

	window.addEventListener('pointermove', onPointerMove, {passive: true})
	document.documentElement.addEventListener('pointerleave', onPointerLeave)
	window.addEventListener('scroll', onScroll, {passive: true})
	document.addEventListener('visibilitychange', onVisibility)
	reducedMotion.addEventListener('change', applyMotionPreference)

	teardown = [
		() => themeObserver.disconnect(),
		() => resizeObserver.disconnect(),
		() => cancelAnimationFrame(pointerFrame),
		() => window.removeEventListener('pointermove', onPointerMove),
		() => document.documentElement.removeEventListener('pointerleave', onPointerLeave),
		() => window.removeEventListener('scroll', onScroll),
		() => document.removeEventListener('visibilitychange', onVisibility),
		() => reducedMotion.removeEventListener('change', applyMotionPreference),
	]

	onScroll()
	applyMotionPreference()
})

onBeforeUnmount(() => {
	teardown.forEach((fn) => fn())
	teardown = []
	renderer?.destroy()
	renderer = null
})
</script>

<template>
	<div ref="root" :data-gl="state" aria-hidden="true" class="bg">
		<div class="bg-mesh"/>
		<canvas ref="canvas" class="bg-canvas"/>
		<div class="bg-grid"/>
		<div class="bg-grain"/>
		<div class="bg-vignette"/>
	</div>
</template>

<style>
/* ---------- Палитры тем ---------- */
:root,
html.light {
	--bg-base: #cdd9fc;
	--mesh-a: rgba(120, 140, 255, 0.6);
	--mesh-b: rgba(190, 140, 255, 0.5);
	--mesh-c: rgba(110, 210, 255, 0.55);
	--mesh-d: rgba(255, 150, 210, 0.45);
	--grid-dot: rgba(255, 255, 255, 0.5);
	--grid-dot-strong: rgba(255, 255, 255, 0.85);
	--grain-opacity: 0.1;
	--vignette: rgba(50, 60, 170, 0.22);
}

html.dark {
	--bg-base: #07080d;
	--mesh-a: rgba(79, 70, 229, 0.32);
	--mesh-b: rgba(147, 51, 234, 0.22);
	--mesh-c: rgba(14, 116, 144, 0.3);
	--mesh-d: rgba(190, 24, 93, 0.16);
	--grid-dot: rgba(160, 170, 255, 0.18);
	--grid-dot-strong: rgba(170, 180, 255, 0.3);
	--grain-opacity: 0.07;
	--vignette: rgba(0, 0, 0, 0.55);
}

html {
	background-color: var(--bg-base);
}

/* ---------- Слои ---------- */
.bg {
	position: fixed;
	inset: 0;
	z-index: -1;
	overflow: hidden;
	pointer-events: none;
	contain: strict;
}

.bg > * {
	position: absolute;
	inset: 0;
}

.bg-mesh {
	background: radial-gradient(60% 55% at 15% 8%, var(--mesh-a), transparent 70%),
	radial-gradient(50% 50% at 88% 18%, var(--mesh-b), transparent 70%),
	radial-gradient(55% 60% at 70% 95%, var(--mesh-c), transparent 70%),
	radial-gradient(45% 45% at 8% 80%, var(--mesh-d), transparent 70%);
}

.bg-canvas {
	width: 100%;
	height: 100%;
	opacity: 0;
	transition: opacity 1.4s ease;
}

.bg[data-gl='live'] .bg-canvas,
.bg[data-gl='still'] .bg-canvas {
	opacity: 1;
}

.bg-grid {
	background-image: radial-gradient(circle at center, var(--grid-dot) 1px, transparent 1.4px),
	radial-gradient(circle at center, var(--grid-dot-strong) 1.6px, transparent 2.1px);
	background-size: 28px 28px, 140px 140px;
	/* Сетка тихо присутствует везде и проявляется вокруг курсора */
	-webkit-mask-image: radial-gradient(380px circle at var(--mx, 50%) var(--my, 24%), rgba(0, 0, 0, calc(0.3 + 0.7 * var(--spot, 0))) 0%, rgba(0, 0, 0, 0.3) 100%);
	mask-image: radial-gradient(380px circle at var(--mx, 50%) var(--my, 24%), rgba(0, 0, 0, calc(0.3 + 0.7 * var(--spot, 0))) 0%, rgba(0, 0, 0, 0.3) 100%);
}

.bg-grain {
	opacity: var(--grain-opacity);
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 1.5 0 0 0 -.4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.bg-vignette {
	background: radial-gradient(120% 90% at 50% 22%, transparent 55%, var(--vignette) 100%);
}

#__nuxt {
	@apply min-h-max h-full w-full;
}
</style>
