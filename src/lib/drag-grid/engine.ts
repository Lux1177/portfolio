/**
 * Чистая логика сетки: коллизии, уплотнение, перемещение с «выталкиванием» соседей.
 * Никаких обращений к DOM и window, поэтому безопасно для SSR и легко тестируется.
 *
 * Алгоритм повторяет подход react-grid-layout: вертикальное уплотнение и вытеснение
 * пересекающихся карточек (сначала пытаемся поставить соседа над перемещаемой, иначе
 * сдвигаем под неё).
 */
import type {GridMetrics, LayoutItem, MotionPreset, PixelBox, Rect} from './types'

export function cloneLayout(layout: readonly LayoutItem[]): LayoutItem[] {
	return layout.map((item) => ({...item}))
}

export function rectToItem(id: string, [x, y, w, h]: Rect): LayoutItem {
	return {id, x, y, w, h}
}

export function collides(a: LayoutItem, b: LayoutItem): boolean {
	if (a.id === b.id) return false
	return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

/** Порядок обхода: сверху вниз, слева направо. */
export function sortLayout(layout: readonly LayoutItem[]): LayoutItem[] {
	return [...layout].sort((a, b) => a.y - b.y || a.x - b.x)
}

export function getFirstCollision(layout: readonly LayoutItem[], item: LayoutItem): LayoutItem | undefined {
	return layout.find((other) => collides(item, other))
}

/** Нижняя граница раскладки в рядах. */
export function bottom(layout: readonly LayoutItem[]): number {
	return layout.reduce((max, item) => Math.max(max, item.y + item.h), 0)
}

/** Прижимает все карточки вверх, не допуская пересечений. Порядок элементов сохраняется. */
export function compact(layout: readonly LayoutItem[]): LayoutItem[] {
	const placed: LayoutItem[] = []

	for (const item of sortLayout(cloneLayout(layout))) {
		item.y = Math.min(bottom(placed), item.y)
		while (item.y > 0 && !getFirstCollision(placed, item)) item.y--

		let hit: LayoutItem | undefined
		while ((hit = getFirstCollision(placed, item))) item.y = hit.y + hit.h

		placed.push(item)
	}

	const byId = new Map(placed.map((item) => [item.id, item]))
	return layout.map((item) => byId.get(item.id)!)
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max)
}

function pushAway(items: LayoutItem[], mover: LayoutItem, moved: Set<string>): void {
	for (const other of sortLayout(items)) {
		if (moved.has(other.id) || !collides(mover, other)) continue
		moved.add(other.id)

		// Сначала пробуем поставить соседа НАД перемещаемой карточкой (получается «обмен местами»)...
		const above: LayoutItem = {...other, y: Math.max(mover.y - other.h, 0)}
		// ...если места нет, сдвигаем сразу под неё.
		other.y = getFirstCollision(items, above) ? mover.y + mover.h : above.y

		pushAway(items, other, moved)
	}
}

/**
 * Ставит карточку `id` в ячейку (x, y), вытесняет пересекающиеся и уплотняет результат.
 * Возвращает НОВУЮ раскладку, входная не изменяется.
 */
export function moveItem(layout: readonly LayoutItem[], id: string, x: number, y: number, cols: number): LayoutItem[] {
	const items = cloneLayout(layout)
	const item = items.find((i) => i.id === id)
	if (!item) return items

	item.x = clamp(Math.round(x), 0, Math.max(0, cols - item.w))
	item.y = Math.max(0, Math.round(y))

	pushAway(items, item, new Set([item.id]))
	return compact(items)
}

function sameLayout(a: readonly LayoutItem[], b: readonly LayoutItem[]): boolean {
	const byId = new Map(b.map((i) => [i.id, i]))
	return a.every((i) => {
		const o = byId.get(i.id)
		return !!o && o.x === i.x && o.y === i.y && o.w === i.w && o.h === i.h
	})
}

/**
 * Шаг с клавиатуры. Сдвигает карточку на 1 ячейку, а если из-за уплотнения раскладка не изменилась
 * (например, соседняя карточка «вернула» её на место), увеличивает шаг, пока что-то не сдвинется.
 * Если двигаться некуда (край сетки), возвращает копию исходной раскладки.
 */
export function moveStep(layout: readonly LayoutItem[], id: string, dx: number, dy: number, cols: number, maxSteps = 24): LayoutItem[] {
	const item = layout.find((i) => i.id === id)
	if (!item) return cloneLayout(layout)

	for (let step = 1; step <= maxSteps; step++) {
		const next = moveItem(layout, id, item.x + dx * step, item.y + dy * step, cols)
		if (!sameLayout(layout, next)) return next
	}
	return cloneLayout(layout)
}

// ---------- Пиксели <-> ячейки ----------

export function columnWidth(m: GridMetrics): number {
	return (m.width - 2 * m.padding - (m.cols - 1) * m.gap) / m.cols
}

/** Ближайшая ячейка для левого верхнего угла карточки (px относительно контейнера). */
export function pixelToCell(left: number, top: number, m: GridMetrics): {x: number; y: number} {
	return {
		x: Math.round((left - m.padding) / (columnWidth(m) + m.gap)),
		y: Math.round((top - m.padding) / (m.rowHeight + m.gap)),
	}
}

// ---------- Время анимации по расстоянию ----------

/** Положение и размер карточки в пикселях относительно контейнера (та же формула, что у CSS-сетки). */
export function cellBox(item: LayoutItem, m: GridMetrics): PixelBox {
	const colw = columnWidth(m)
	return {
		left: m.padding + item.x * (colw + m.gap),
		top: m.padding + item.y * (m.rowHeight + m.gap),
		width: item.w * colw + (item.w - 1) * m.gap,
		height: item.h * m.rowHeight + (item.h - 1) * m.gap,
	}
}

/** Путь карточки: больший из сдвига и изменения размера (карточка может не двигаться, а только менять размер). */
export function travelDistance(from: PixelBox, to: PixelBox): number {
	return Math.max(
		Math.hypot(to.left - from.left, to.top - from.top),
		Math.hypot(to.width - from.width, to.height - from.height),
	)
}

/**
 * Длительность перелёта. Между minMs и maxMs время пропорционально пути, то есть скорость постоянна:
 * дальние карточки летят дольше ближних, но не быстрее. Если двигаться некуда, возвращает 0.
 */
export function travelDuration(distancePx: number, preset: MotionPreset): number {
	if (distancePx < 0.5) return 0
	return Math.round(Math.min(preset.maxMs, Math.max(preset.minMs, distancePx / preset.pxPerMs)))
}

/**
 * Единый пресет движения. И смена вкладки, и перестроение при перетаскивании (включая возврат отпущенной
 * карточки и плейсхолдер места) используют его вместе с одной кривой easing, поэтому анимации выглядят одинаково.
 */
export const MOTION: MotionPreset = {minMs: 340, maxMs: 1900, pxPerMs: 0.85}
