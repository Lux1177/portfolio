import type {GridOptions} from "@/lib/drag-grid";

/** Параметры сетки. Брейкпоинты должны совпадать с ключами layouts в tiles.ts. */
export const GRID_OPTIONS = {
	cols: 12,
	gap: 15,
	padding: 15,
	breakpoints: [
		// На телефоне перетаскивание выключено: оно мешает скроллу.
		{name: 'mobile', minWidth: 0, rowHeight: 30, draggable: false},
		{name: 'md', minWidth: 800, rowHeight: 11},
		{name: 'desktop', minWidth: 1200, rowHeight: 27},
	],
} as const satisfies GridOptions

export type PortfolioBreakpoint = typeof GRID_OPTIONS.breakpoints[number]['name']
export const tabs = ['all', 'about', 'work'] as const
export type PortfolioTab = typeof tabs[number]
