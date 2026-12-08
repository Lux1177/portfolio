<script lang="ts" setup>
/**
 * DragGrid: сетка с перетаскиванием, без зависимостей и без обращений к браузеру при импорте (SSR-safe).
 *
 * Как это устроено:
 *  - Позиции карточек задаются CSS-переменными (--x/--y/--w/--h для каждого брейкпоинта), а брейкпоинт
 *    выбирает сгенерированный CSS (@media). Поэтому первый кадр верный и без JS.
 *  - Размеры считаются через container query units (100cqw), движение идёт через transform (GPU).
 *  - Смена вкладки меняет переменные, и карточки плавно «переезжают» (CSS transition со ступенчатой задержкой).
 *  - Перетаскивание: Pointer Events + логика из engine.ts (вытеснение соседей и уплотнение).
 *  - С клавиатуры: Space/Enter берёт карточку, стрелки двигают, Space кладёт, Esc отменяет.
 */
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch} from 'vue'
import {
	bottom, cellBox, moveItem, moveStep, MOTION, pixelToCell, rectToItem, sortLayout, travelDistance, travelDuration,
} from './engine'
import type {GridMetrics, GridOptions, LayoutItem, MotionPreset, PixelBox, TileDef} from './types'
import {useActiveBreakpoint} from './use-breakpoint'

const props = withDefaults(defineProps<{
	tiles: readonly TileDef[]
	/** Ключ текущей вкладки: layouts[брейкпоинт][tab]. */
	tab: string
	options: GridOptions
	draggable?: boolean
}>(), {draggable: true})

interface DragState {
	id: string
	pointerId: number
	startX: number
	startY: number
	grabX: number
	grabY: number
	active: boolean
	left: number
	top: number
	cell: {x: number; y: number}
	base: LayoutItem[]
	items: LayoutItem[]
}

interface KeyboardState {
	id: string
	base: LayoutItem[]
	items: LayoutItem[]
}

const DRAG_THRESHOLD_PX = 5
// Страховка: даже если какой-то transition завис, режим анимации не должен остаться включённым навсегда
const MOTION_TIMEOUT_MS = 4500
// Формы остаются кликабельными; ссылки и кнопки тянуть МОЖНО (клик после перетаскивания гасится)
const IGNORE_SELECTOR = 'input, select, textarea, [data-no-drag]'

const uid = useId()
const root = ref<HTMLElement | null>(null)
const mounted = ref(false)
const motion = ref<'' | 'tab' | 'drag'>('')
const announcement = ref('')
/** Время перелёта каждой карточки, мс: считается по её собственному пути (см. planMotion). */
const durations = shallowRef<Map<string, number>>(new Map())
const longestMs = ref(0)
/** Время переезда плейсхолдера (места для отпускания): считается так же, как для карточек. */
const placeholderMs = ref(0)

const activeName = useActiveBreakpoint(props.options.breakpoints)
const bpIndex = computed(() => Math.max(0, props.options.breakpoints.findIndex((b) => b.name === activeName.value)))
const canDrag = computed(() =>
	mounted.value && props.draggable && props.options.breakpoints[bpIndex.value]?.draggable !== false)

// ---------- Раскладки ----------

const drag = shallowRef<DragState | null>(null)
const keyboard = shallowRef<KeyboardState | null>(null)
/** Пользовательская раскладка после перетаскивания; живёт до смены вкладки. */
const custom = shallowRef<{tab: string; bp: string; items: LayoutItem[]} | null>(null)

function dataLayout(bpName: string, tab: string = props.tab): LayoutItem[] {
	return props.tiles.map((tile) => {
		const byTab = tile.layouts[bpName]
		const rect = byTab?.[tab] ?? byTab?.all
		if (!rect) throw new Error(`Missing layout for ${tile.id} at ${bpName}/${tab}`)
		return rectToItem(tile.id, rect)
	})
}

/** То, что сейчас меняет пользователь: перетаскивание, клавиатура или итог прошлого перетаскивания. */
const working = computed<LayoutItem[] | null>(() => {
	if (drag.value?.active) return drag.value.items
	if (keyboard.value) return keyboard.value.items
	const c = custom.value
	return c && c.tab === props.tab && c.bp === activeName.value ? c.items : null
})

const layouts = computed(() => props.options.breakpoints.map((bp, k) =>
	k === bpIndex.value && working.value ? working.value : dataLayout(bp.name)))

const order = computed(() => new Map(sortLayout(layouts.value[bpIndex.value] ?? []).map((item, rank) => [item.id, rank])))

// ---------- Стили ----------

const css = computed(() => {
	const {cols, gap, padding, breakpoints} = props.options
	const scope = `[data-dg="${uid}"]`
	let out = `${scope}{--cols:${cols};--gap:${gap}px;--pad:${padding}px}`
	breakpoints.forEach((bp, k) => {
		const rule = `${scope}{--rowh:${bp.rowHeight}px;--rows:var(--rows${k})}` +
			`${scope} .dg-item{--x:var(--x${k});--y:var(--y${k});--w:var(--w${k});--h:var(--h${k})}`
		out += bp.minWidth > 0 ? `@media (min-width:${bp.minWidth}px){${rule}}` : rule
	})
	return out
})

const rootStyle = computed(() => ({
	...Object.fromEntries(layouts.value.map((items, k) => [`--rows${k}`, bottom(items)])),
	// Высота контейнера меняется за то же время, что и самая долгая карточка
	'--dur-max': longestMs.value ? `${longestMs.value}ms` : undefined,
}))

function itemStyle(tile: TileDef): Record<string, string | number> {
	const style: Record<string, string | number> = {'--order': order.value.get(tile.id) ?? 0}
	layouts.value.forEach((items, k) => {
		const item = items.find((i) => i.id === tile.id)
		if (!item) return
		style[`--x${k}`] = item.x
		style[`--y${k}`] = item.y
		style[`--w${k}`] = item.w
		style[`--h${k}`] = item.h
	})
	const ms = durations.value.get(tile.id)
	if (ms) style['--dur'] = `${ms}ms`
	const d = drag.value
	if (d?.active && d.id === tile.id) {
		style['--dx'] = `${d.left}px`
		style['--dy'] = `${d.top}px`
	}
	return style
}

const placeholderStyle = computed(() => {
	const d = drag.value
	const item = d?.active ? d.items.find((i) => i.id === d.id) : undefined
	if (!item) return {}
	return {'--x': item.x, '--y': item.y, '--w': item.w, '--h': item.h, '--dur': placeholderMs.value ? `${placeholderMs.value}ms` : undefined}
})

function labelOf(tile: TileDef): string {
	return tile.label ?? tile.id.replace(/-/g, ' ')
}

// ---------- Режим анимации ----------

let motionToken = 0

/** Включает анимацию. С settle=true выключит её сама, когда закончатся все запущенные transition. */
function startMotion(kind: 'tab' | 'drag', settle = false) {
	motionToken++
	motion.value = kind
	if (settle) void settleMotion(motionToken)
}

async function settleMotion(token: number) {
	await nextTick()
	// Transition создаётся на ближайшем пересчёте стилей: ждём пару кадров, чтобы они уже попали в getAnimations()
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

	const el = root.value
	const running = el && typeof el.getAnimations === 'function'
		? el.getAnimations({subtree: true}).filter((a) => 'transitionProperty' in a)
		: []

	await Promise.race([
		Promise.allSettled(running.map((a) => a.finished)),
		new Promise((resolve) => setTimeout(resolve, MOTION_TIMEOUT_MS)),
	])
	// Если за это время началась другая анимация, она сама отвечает за сброс
	if (token === motionToken) motion.value = ''
}

/** Раскладка активного брейкпоинта до смены вкладки (с учётом того, что пользователь успел наперетаскивать). */
function layoutBeforeTabChange(oldTab: string): LayoutItem[] {
	if (drag.value?.active) return drag.value.items
	if (keyboard.value) return keyboard.value.items
	const c = custom.value
	return c && c.tab === oldTab && c.bp === activeName.value ? c.items : dataLayout(activeName.value, oldTab)
}

watch(() => props.tab, (_tab, oldTab) => {
	const before = layoutBeforeTabChange(oldTab)
	drag.value = null
	keyboard.value = null
	custom.value = null
	planMotion(before, dataLayout(activeName.value), MOTION)
	startMotion('tab', true)
})

/**
 * Время перелёта каждой карточки = её путь в пикселях / скорость (см. travelDuration).
 * Поэтому дальние карточки летят дольше ближних, а скорость у всех одинакова.
 */
function planMotion(before: readonly LayoutItem[], after: readonly LayoutItem[], preset: MotionPreset, skipId?: string) {
	const el = root.value
	if (!el) return
	const metrics = metricsFor(el.getBoundingClientRect().width)
	const was = new Map(before.map((i) => [i.id, i]))
	const next = new Map(durations.value)
	let longest = 0

	for (const item of after) {
		const old = was.get(item.id)
		if (!old || item.id === skipId) continue
		const ms = travelDuration(travelDistance(cellBox(old, metrics), cellBox(item, metrics)), preset)
		if (ms > 0) {
			next.set(item.id, ms)
			longest = Math.max(longest, ms)
		}
	}
	durations.value = next
	longestMs.value = longest || preset.minMs
}

/** Время возврата отпущенной карточки: от точки, где её бросили, до своей ячейки. */
function planDropMotion(d: DragState, finalItems: readonly LayoutItem[]) {
	const el = root.value
	const slot = finalItems.find((i) => i.id === d.id)
	const held = d.items.find((i) => i.id === d.id)
	if (!el || !slot || !held) return
	const metrics = metricsFor(el.getBoundingClientRect().width)
	const target = cellBox(slot, metrics)
	const size = cellBox(held, metrics)
	const from: PixelBox = {left: d.left, top: d.top, width: size.width, height: size.height}
	const ms = travelDuration(travelDistance(from, target), MOTION)
	if (!ms) return
	durations.value = new Map(durations.value).set(d.id, ms)
	longestMs.value = Math.max(longestMs.value, ms)
}

// ---------- Перетаскивание мышью ----------

let frame = 0
let lastMove: PointerEvent | null = null

function metricsFor(width: number): GridMetrics {
	const {cols, gap, padding, breakpoints} = props.options
	return {cols, gap, padding, rowHeight: (breakpoints[bpIndex.value] ?? breakpoints[0]).rowHeight, width}
}

function currentItems(): LayoutItem[] {
	return working.value ?? dataLayout(activeName.value)
}

function onPointerDown(e: PointerEvent, tile: TileDef) {
	if (!canDrag.value || e.button !== 0 || e.pointerType === 'touch') return
	if ((e.target as Element).closest(IGNORE_SELECTOR)) return

	const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
	const base = currentItems()
	const self = base.find((i) => i.id === tile.id)!

	drag.value = {
		id: tile.id, pointerId: e.pointerId,
		startX: e.clientX, startY: e.clientY,
		grabX: e.clientX - rect.left, grabY: e.clientY - rect.top,
		active: false, left: 0, top: 0, cell: {x: self.x, y: self.y}, base, items: base,
	}

	// Слушаем window, а не сам элемент: без pointer capture клик по ссылке внутри карточки остаётся обычным кликом
	window.addEventListener('pointermove', onPointerMove)
	window.addEventListener('pointerup', onPointerUp)
	window.addEventListener('pointercancel', onPointerCancel)
}

function stopListening() {
	window.removeEventListener('pointermove', onPointerMove)
	window.removeEventListener('pointerup', onPointerUp)
	window.removeEventListener('pointercancel', onPointerCancel)
}

function onPointerMove(e: PointerEvent) {
	const d = drag.value
	if (!d || e.pointerId !== d.pointerId) return
	if (!d.active && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < DRAG_THRESHOLD_PX) return

	lastMove = e
	if (!frame) frame = requestAnimationFrame(applyMove)
}

function applyMove() {
	frame = 0
	const d = drag.value
	const e = lastMove
	if (!d || !e || !root.value) return

	const box = root.value.getBoundingClientRect()
	const left = e.clientX - d.grabX - box.left
	const top = e.clientY - d.grabY - box.top
	const cell = pixelToCell(left, top, metricsFor(box.width))

	let items = d.items
	if (!d.active || cell.x !== d.cell.x || cell.y !== d.cell.y) {
		items = moveItem(d.base, d.id, cell.x, cell.y, props.options.cols)
		planMotion(d.items, items, MOTION, d.id)
		const was = d.items.find((i) => i.id === d.id)
		const now = items.find((i) => i.id === d.id)
		if (was && now) {
			const m = metricsFor(box.width)
			placeholderMs.value = travelDuration(travelDistance(cellBox(was, m), cellBox(now, m)), MOTION) || placeholderMs.value
		}
	}
	if (!d.active) startMotion('drag')

	drag.value = {...d, active: true, left, top, cell, items}
}

function endDrag(commit: boolean, waitForRelease = false) {
	const d = drag.value
	if (!d) return
	stopListening()
	cancelAnimationFrame(frame)
	frame = 0

	if (d.active) {
		// При отмене соседи возвращаются на прежние места; сама карточка летит в свою ячейку
		const finalItems = commit ? d.items : d.base
		planMotion(d.items, finalItems, MOTION, d.id)
		planDropMotion(d, finalItems)
		if (commit) custom.value = {tab: props.tab, bp: activeName.value, items: d.items}
		// После Escape кнопка мыши ещё зажата: клик придёт при её отпускании, поэтому гасим его тогда
		if (waitForRelease) window.addEventListener('pointerup', swallowNextClick, {once: true})
		else swallowNextClick()
		startMotion('drag', true)
	}
	drag.value = null
}

/** Браузер шлёт click после pointerup: гасим его, чтобы перетаскивание не «нажимало» ссылки и кнопки. */
function swallowNextClick() {
	const handler = (e: MouseEvent) => {
		e.stopPropagation()
		e.preventDefault()
	}
	window.addEventListener('click', handler, {capture: true, once: true})
	setTimeout(() => window.removeEventListener('click', handler, true), 120)
}

function onPointerUp(e: PointerEvent) {
	if (drag.value && e.pointerId === drag.value.pointerId) endDrag(true)
}

function onPointerCancel(e: PointerEvent) {
	if (drag.value && e.pointerId === drag.value.pointerId) endDrag(false)
}

function onWindowKeydown(e: KeyboardEvent) {
	if (e.key === 'Escape' && drag.value?.active) endDrag(false, true)
}

// ---------- Перетаскивание с клавиатуры ----------

const ARROWS: Record<string, [number, number]> = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}

function describe(items: LayoutItem[], tile: TileDef): string {
	const item = items.find((i) => i.id === tile.id)!
	return `${labelOf(tile)}: column ${item.x + 1}, row ${item.y + 1}`
}

function onKeydown(e: KeyboardEvent, tile: TileDef) {
	// Не перехватываем клавиши внутри ссылок и кнопок карточки
	if (!canDrag.value || e.target !== e.currentTarget) return
	const k = keyboard.value

	if (e.key === ' ' || e.key === 'Enter') {
		e.preventDefault()
		if (!k) {
			const base = currentItems()
			keyboard.value = {id: tile.id, base, items: base}
			announcement.value = `Picked up ${describe(base, tile)}. Use arrow keys to move, Space to drop, Escape to cancel.`
		} else {
			custom.value = {tab: props.tab, bp: activeName.value, items: k.items}
			keyboard.value = null
			startMotion('drag', true)
			announcement.value = `Dropped. ${describe(k.items, tile)}`
		}
	} else if (k && k.id === tile.id && e.key in ARROWS) {
		e.preventDefault()
		const direction = ARROWS[e.key]
		if (!direction) return
		const [dx, dy] = direction
		const self = k.items.find((i) => i.id === tile.id)!
		const items = moveStep(k.items, tile.id, dx, dy, props.options.cols)
		const moved = items.find((i) => i.id === tile.id)!
		if (moved.x === self.x && moved.y === self.y) {
			announcement.value = `Cannot move further. ${describe(items, tile)}`
			return
		}
		planMotion(k.items, items, MOTION)
		keyboard.value = {...k, items}
		startMotion('drag')
		announcement.value = describe(items, tile)
	} else if (k && e.key === 'Escape') {
		e.preventDefault()
		planMotion(k.items, k.base, MOTION)
		keyboard.value = null
		startMotion('drag', true)
		announcement.value = `Cancelled. ${describe(k.base, tile)}`
	}
}

function onBlur(e: FocusEvent) {
	// Фокус ушёл с карточки: отменяем «взятие», чтобы раскладка не осталась в промежуточном состоянии
	if (keyboard.value && e.target === e.currentTarget) {
		planMotion(keyboard.value.items, keyboard.value.base, MOTION)
		keyboard.value = null
		startMotion('drag', true)
	}
}

onMounted(() => {
	mounted.value = true
	window.addEventListener('keydown', onWindowKeydown)
})

onBeforeUnmount(() => {
	window.removeEventListener('keydown', onWindowKeydown)
	stopListening()
	cancelAnimationFrame(frame)
	motionToken++
})
</script>

<template>
	<div
		ref="root"
		:class="{'dg-dragging': drag?.active}"
		:data-dg="uid"
		:data-draggable="canDrag ? '' : undefined"
		:data-motion="motion || undefined"
		:style="rootStyle"
		class="dg"
	>
		<!-- :innerHTML, а не v-html: на <component> v-html в SSR игнорируется и стиль уезжал бы пустым -->
		<component :is="'style'" :innerHTML="css"/>
		<div
			v-for="tile in tiles"
			:key="tile.id"
			:aria-label="canDrag ? labelOf(tile) : undefined"
			:aria-roledescription="canDrag ? 'draggable card' : undefined"
			:class="{'is-dragging': drag?.active && drag.id === tile.id, 'is-grabbed': keyboard?.id === tile.id}"
			:role="canDrag ? 'group' : undefined"
			:style="itemStyle(tile)"
			:tabindex="canDrag ? 0 : undefined"
			class="dg-item"
			@blur="onBlur"
			@dragstart.prevent
			@keydown="onKeydown($event, tile)"
			@pointerdown="onPointerDown($event, tile)"
		>
			<slot :tile="tile"/>
		</div>
		<div v-if="drag?.active" :style="placeholderStyle" aria-hidden="true" class="dg-placeholder"/>
		<div aria-live="assertive" class="dg-sr" role="status">{{ announcement }}</div>
	</div>
</template>

<style>
.dg {
	position: relative;
	/* Нужен, чтобы 100cqw внутри карточек был шириной сетки */
	container-type: inline-size;
	height: calc(var(--rows) * var(--rowh) + (var(--rows) - 1) * var(--gap) + 2 * var(--pad));
}

.dg-item,
.dg-placeholder {
	--colw: calc((100cqw - 2 * var(--pad) - (var(--cols) - 1) * var(--gap)) / var(--cols));
	position: absolute;
	top: 0;
	left: 0;
	box-sizing: border-box;
	width: calc(var(--w) * var(--colw) + (var(--w) - 1) * var(--gap));
	height: calc(var(--h) * var(--rowh) + (var(--h) - 1) * var(--gap));
	transform: translate(
		calc(var(--pad) + var(--x) * (var(--colw) + var(--gap))),
		calc(var(--pad) + var(--y) * (var(--rowh) + var(--gap)))
	);
}

/* Анимация включается только во время смены вкладки и перетаскивания: при обычном ресайзе окна
   карточки двигаются мгновенно, а не «плывут» за курсором. */
.dg {
	/* Разгон в начале и длинное мягкое торможение в конце. Время у каждой карточки своё (--dur из JS). */
	--dg-ease: cubic-bezier(0.6, 0, 0.2, 1);
	--dg-duration: 0.65s;
}

.dg[data-motion] {
	transition: height var(--dur-max, var(--dg-duration)) var(--dg-ease);
}

/* Одно и то же для карточек и плейсхолдера, при смене вкладки и при перетаскивании */
.dg[data-motion] .dg-item,
.dg[data-motion] .dg-placeholder {
	transition: transform var(--dur, var(--dg-duration)) var(--dg-ease), width var(--dur, var(--dg-duration)) var(--dg-ease),
	height var(--dur, var(--dg-duration)) var(--dg-ease);
}

/* Волна: карточки стартуют по очереди, сверху вниз */
.dg[data-motion='tab'] .dg-item {
	transition-delay: calc(var(--order) * 14ms);
}

.dg[data-draggable] .dg-item {
	cursor: grab;
}

.dg-item.is-dragging {
	z-index: 5;
	cursor: grabbing;
	transition: none !important;
	transform: translate(var(--dx), var(--dy)) scale(1.02);
	box-shadow: 0 22px 48px rgb(0 0 0 / 0.28);
}

.dg-dragging {
	user-select: none;
	-webkit-user-select: none;
}

.dg-placeholder {
	z-index: -1;
	pointer-events: none;
	border-radius: var(--dg-radius, 1.6rem);
	border: 2px dashed currentColor;
	opacity: 0.18;
}

.dg-item:focus-visible {
	outline: 2px solid #38bdf8;
	outline-offset: 3px;
}

.dg-item.is-grabbed {
	z-index: 4;
	outline-style: dashed;
	box-shadow: 0 14px 34px rgb(0 0 0 / 0.22);
}

.dg-sr {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
	white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
	.dg,
	.dg .dg-item,
	.dg .dg-placeholder {
		transition: none !important;
	}
}
</style>
