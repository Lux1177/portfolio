import {mixPalette} from './palette'
import {QualityController} from './quality'
import {fragmentShader, VERTEX_SHADER} from './shader'

export interface AuroraOptions {
	/** Внутренних пикселей шейдера на один css-пиксель (меньше = дешевле). */
	baseScale?: number
	maxFps?: number
	octaves?: number
	/** Автоматический дрейф «курсора» для тач-экранов. */
	drift?: boolean
	onContextLost?: () => void
	onContextRestored?: () => void
}

/** Момент времени для статичного кадра (prefers-reduced-motion): подобран по композиции. */
export const STILL_TIME = 31

const UNIFORMS = ['u_res', 'u_time', 'u_mouse', 'u_mouseOn', 'u_scroll', 'u_base', 'u_c0', 'u_c1', 'u_c2', 'u_c3', 'u_glow', 'u_glow2', 'u_line', 'u_glowAmt', 'u_lineAmt', 'u_haloAmt'] as const
type UniformName = typeof UNIFORMS[number]

/** WebGL2-рендерер фона. Создаётся через AuroraRenderer.create(): вернёт null, если WebGL2 недоступен. */
export class AuroraRenderer {
	private gl!: WebGL2RenderingContext
	private program: WebGLProgram | null = null
	private uniforms = {} as Record<UniformName, WebGLUniformLocation | null>
	private raf = 0
	private lastDrawn = 0
	private startedAt = performance.now()
	private readonly quality: QualityController
	private readonly frameInterval: number
	private readonly octaves: number

	private paletteFrom = 0
	private paletteTarget = 0
	private paletteStarted = 0
	private mouse = {x: 0.5, y: 0.6, on: 0}
	private scroll = 0
	private drift: boolean
	private cssW = 1
	private cssH = 1

	private constructor(private readonly canvas: HTMLCanvasElement, private readonly opts: AuroraOptions) {
		const base = opts.baseScale ?? 0.6
		const fps = opts.maxFps ?? 30
		this.frameInterval = 1000 / fps
		this.octaves = opts.octaves ?? 4
		this.drift = !!opts.drift
		this.quality = new QualityController(base, {min: 0.3, max: base, targetMs: this.frameInterval})
	}

	static create(canvas: HTMLCanvasElement, opts: AuroraOptions = {}): AuroraRenderer | null {
		const renderer = new AuroraRenderer(canvas, opts)
		return renderer.init() ? renderer : null
	}

	private init(): boolean {
		const gl = this.canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'})
		if (!gl) return false
		this.gl = gl

		this.canvas.addEventListener('webglcontextlost', this.handleLost)
		this.canvas.addEventListener('webglcontextrestored', this.handleRestored)
		return this.build()
	}

	private build(): boolean {
		const gl = this.gl
		const compile = (type: number, source: string) => {
			const shader = gl.createShader(type)!
			gl.shaderSource(shader, source)
			gl.compileShader(shader)
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
				console.warn('[aurora-bg] shader:', gl.getShaderInfoLog(shader))
				return null
			}
			return shader
		}
		const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER)
		const fs = compile(gl.FRAGMENT_SHADER, fragmentShader(this.octaves))
		if (!vs || !fs) return false

		const program = gl.createProgram()!
		gl.attachShader(program, vs)
		gl.attachShader(program, fs)
		gl.linkProgram(program)
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			console.warn('[aurora-bg] link:', gl.getProgramInfoLog(program))
			return false
		}
		gl.useProgram(program)
		this.program = program
		for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name)
		this.resize()
		return true
	}

	// ---------- Управление ----------

	private paletteProgress(now: number): number {
		const progress = Math.min(1, (now - this.paletteStarted) / 180)
		return this.paletteFrom + (this.paletteTarget - this.paletteFrom) * progress
	}

	setDark(dark: boolean, animate = false): void {
		const now = performance.now()
		const target = dark ? 1 : 0
		this.paletteFrom = animate ? this.paletteProgress(now) : target
		this.paletteTarget = target
		this.paletteStarted = now
	}

	setPointer(nx: number, ny: number, on: number): void {
		this.mouse = {x: nx, y: ny, on}
		if (on > 0.001) this.drift = false
	}

	setScroll(px: number): void {
		this.scroll = px
	}

	/** Подгоняет размер канваса под размер на экране и текущий масштаб качества. */
	resize(): void {
		this.cssW = Math.max(1, this.canvas.clientWidth)
		this.cssH = Math.max(1, this.canvas.clientHeight)
		// Bound fragment work on large and ultrawide displays.
		const scale = Math.min(this.quality.scale, Math.sqrt(430_000 / (this.cssW * this.cssH)))
		const w = Math.max(2, Math.round(this.cssW * scale))
		const h = Math.max(2, Math.round(this.cssH * scale))
		if (this.canvas.width !== w || this.canvas.height !== h) {
			this.canvas.width = w
			this.canvas.height = h
		}
		this.gl.viewport(0, 0, w, h)
	}

	/** Рисует кадр прямо сейчас (например, сразу после смены темы, до снимка View Transition). */
	renderNow(timeSec = (performance.now() - this.startedAt) / 1000 + STILL_TIME): void {
		this.draw(timeSec)
	}

	start(): void {
		if (this.raf || !this.program) return
		this.lastDrawn = 0
		this.raf = requestAnimationFrame(this.tick)
	}

	stop(): void {
		cancelAnimationFrame(this.raf)
		this.raf = 0
	}

	get running(): boolean {
		return this.raf !== 0
	}

	destroy(): void {
		this.stop()
		this.canvas.removeEventListener('webglcontextlost', this.handleLost)
		this.canvas.removeEventListener('webglcontextrestored', this.handleRestored)
		this.gl.getExtension('WEBGL_lose_context')?.loseContext()
		this.program = null
	}

	// ---------- Внутреннее ----------

	private tick = (now: number) => {
		this.raf = requestAnimationFrame(this.tick)
		const dt = now - this.lastDrawn
		if (this.lastDrawn && dt < this.frameInterval - 2) return

		this.lastDrawn = now
		this.draw((now - this.startedAt) / 1000 + STILL_TIME)

		const next = this.lastDrawn && dt < 1000 ? this.quality.push(dt) : undefined
		if (next !== undefined) this.resize()
	}

	private draw(t: number): void {
		const gl = this.gl
		if (!this.program || gl.isContextLost()) return

		let {x, y, on} = this.mouse
		if (this.drift) {
			// Нет курсора (тач): световое пятно медленно бродит по экрану
			x = 0.5 + 0.3 * Math.sin(t * 0.11)
			y = 0.55 + 0.25 * Math.sin(t * 0.083 + 1.3)
			on = 0.7
		}
		const u = this.uniforms
		const p = mixPalette(this.paletteProgress(performance.now()))
		gl.uniform2f(u.u_res, this.canvas.width, this.canvas.height)
		gl.uniform1f(u.u_time, t)
		gl.uniform2f(u.u_mouse, x, y)
		gl.uniform1f(u.u_mouseOn, on)
		gl.uniform1f(u.u_scroll, this.scroll)
		gl.uniform3fv(u.u_base, p.base)
		gl.uniform3fv(u.u_c0, p.c0)
		gl.uniform3fv(u.u_c1, p.c1)
		gl.uniform3fv(u.u_c2, p.c2)
		gl.uniform3fv(u.u_c3, p.c3)
		gl.uniform3fv(u.u_glow, p.glow)
		gl.uniform3fv(u.u_glow2, p.glow2)
		gl.uniform3fv(u.u_line, p.line)
		gl.uniform1f(u.u_glowAmt, p.glowAmt)
		gl.uniform1f(u.u_lineAmt, p.lineAmt)
		gl.uniform1f(u.u_haloAmt, p.haloAmt)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}

	private handleLost = (e: Event) => {
		e.preventDefault()
		this.stop()
		this.opts.onContextLost?.()
	}

	private handleRestored = () => {
		if (this.build()) this.opts.onContextRestored?.()
	}
}
