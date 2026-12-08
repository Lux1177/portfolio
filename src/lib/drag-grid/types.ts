import type {Component} from 'vue'

/** Позиция и размер на сетке в ячейках: [x, y, w, h]. */
export type Rect = readonly [x: number, y: number, w: number, h: number]

export interface LayoutItem {
	id: string
	x: number
	y: number
	w: number
	h: number
}

/** Описание карточки: компонент и её раскладка для каждого брейкпоинта и вкладки. */
export interface TileDef<B extends string = string, T extends string = string> {
	id: string
	component: Component
	/** Подпись для скринридера при перетаскивании с клавиатуры. По умолчанию строится из id. */
	label?: string
	/** layouts[брейкпоинт][вкладка] = [x, y, w, h] */
	layouts: Record<B, Record<T, Rect>>
}

export interface BreakpointDef {
	name: string
	/** Минимальная ширина окна (px), с которой действует брейкпоинт. Первый должен иметь 0. */
	minWidth: number
	rowHeight: number
	/** false: на этом брейкпоинте перетаскивание выключено (например, на телефоне). По умолчанию true. */
	draggable?: boolean
}

export interface GridOptions {
	cols: number
	/** Зазор между ячейками, px. */
	gap: number
	/** Внутренний отступ контейнера, px. */
	padding: number
	/** По возрастанию minWidth. */
	breakpoints: readonly [BreakpointDef, ...BreakpointDef[]]
}

export interface GridMetrics {
	cols: number
	gap: number
	padding: number
	rowHeight: number
	/** Ширина контейнера, px. */
	width: number
}

/** Параметры длительности анимации: время зависит от пройденного пути (скорость одинакова для всех карточек). */
export interface MotionPreset {
	/** Нижняя граница, мс: даже на крошечный сдвиг уходит заметное время. */
	minMs: number
	/** Верхняя граница, мс: самые дальние перелёты не растягиваются бесконечно. */
	maxMs: number
	/** Средняя скорость в px/мс (между границами время растёт пропорционально пути). */
	pxPerMs: number
}

export interface PixelBox {
	left: number
	top: number
	width: number
	height: number
}
