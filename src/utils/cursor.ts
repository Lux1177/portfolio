/** Состояния кастомного курсора. */
export type CursorState = 'default' | 'link' | 'grab' | 'drag'

/** Элементы, на которых курсор показывает «кликабельно». */
export const INTERACTIVE_SELECTOR = 'a, button, label, [role="button"], input, select, textarea, [data-cursor="link"]'
/** Карточка, которую можно перетаскивать (DragGrid ставит data-draggable только когда перетаскивание включено). */
export const DRAGGABLE_SELECTOR = '.dg[data-draggable] .dg-item'

export interface TargetLike {
	closest(selector: string): unknown
}

/**
 * Экспоненциальное сглаживание, не зависящее от частоты кадров: за любое время dt
 * значение проходит одну и ту же долю пути, а два шага dt/2 дают тот же результат, что один шаг dt.
 * tauMs <= 0 отключает сглаживание (для prefers-reduced-motion).
 */
export function follow(current: number, target: number, dtMs: number, tauMs: number): number {
	if (tauMs <= 0) return target
	return current + (target - current) * (1 - Math.exp(-Math.max(0, dtMs) / tauMs))
}

export function isSettled(a: number, b: number, epsilon = 0.15): boolean {
	return Math.abs(a - b) < epsilon
}

/** Какое состояние курсора показать над элементом (приоритет: перетаскивание > ссылка > карточка > обычный). */
export function classifyTarget(target: TargetLike | null, dragging: boolean): CursorState {
	if (dragging) return 'drag'
	if (!target) return 'default'
	if (target.closest(INTERACTIVE_SELECTOR)) return 'link'
	if (target.closest(DRAGGABLE_SELECTOR)) return 'grab'
	return 'default'
}
