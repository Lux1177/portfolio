import type {GridOptions} from "@/lib/drag-grid";

/** Параметры сетки. Брейкпоинты должны совпадать с ключами layouts в tiles.ts. */
export const GRID_OPTIONS: GridOptions = {
	cols: 12,
	gap: 15,
	padding: 15,
	breakpoints: [
		// На телефоне перетаскивание выключено: оно мешает скроллу.
		{name: 'mobile', minWidth: 0, rowHeight: 30, draggable: false},
		{name: 'md', minWidth: 800, rowHeight: 11},
		{name: 'desktop', minWidth: 1200, rowHeight: 27},
	],
}
