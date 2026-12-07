/**
 * Адаптивное разрешение: если кадры идут медленнее целевых, шейдер рисуется в меньшем разрешении,
 * если с запасом справляется, постепенно возвращает резкость. Чистая логика, без DOM.
 */
export interface QualityOptions {
	min: number
	max: number
	/** Целевое время кадра, мс (например, 33.3 для 30 fps). */
	targetMs: number
	/** Сколько кадров усреднять перед решением. */
	window?: number
}

export class QualityController {
	private samples: number[] = []
	private goodWindows = 0
	private readonly window: number

	constructor(public scale: number, private readonly opts: QualityOptions) {
		this.window = opts.window ?? 45
	}

	/** Принимает время между кадрами; возвращает новый масштаб, если его нужно изменить. */
	push(deltaMs: number): number | undefined {
		// Кадры после вкладки в фоне и прочие паузы (>400мс) не показатель производительности
		if (deltaMs > 400) return undefined
		this.samples.push(deltaMs)
		if (this.samples.length < this.window) return undefined

		const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length
		this.samples = []
		const {min, max, targetMs} = this.opts

		if (avg > targetMs * 1.45 && this.scale > min) {
			this.goodWindows = 0
			this.scale = Math.max(min, +(this.scale * 0.82).toFixed(3))
			return this.scale
		}
		// Возвращаем резкость осторожно: только после нескольких «хороших» окон подряд
		if (avg < targetMs * 1.12 && this.scale < max) {
			this.goodWindows++
			if (this.goodWindows >= 4) {
				this.goodWindows = 0
				this.scale = Math.min(max, +(this.scale * 1.12).toFixed(3))
				return this.scale
			}
		} else {
			this.goodWindows = 0
		}
		return undefined
	}
}
