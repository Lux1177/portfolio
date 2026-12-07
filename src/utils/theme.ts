export type Theme = 'light' | 'dark'

export interface Point {
	x: number
	y: number
}

export interface SetThemeOptions {
	/** Сохранять ли выбор в localStorage (false для смены, пришедшей из системы или другой вкладки). */
	persist?: boolean
}

// Минимальные типы View Transitions API: не зависим от версии lib.dom в TypeScript.
interface ViewTransitionLike {
	ready: Promise<void>
	finished: Promise<void>
	skipTransition(): void
}

type DocumentWithViewTransitions = Document & {
	startViewTransition?: (update: () => void | Promise<void>) => ViewTransitionLike
}

const STORAGE_KEY = 'theme'
const FADE_MS = 600
const LIVE_SELECTOR = '[data-theme-live]'
// Опережение: цвета «живых» элементов начинают меняться чуть раньше, чем волна дойдёт до их центра.
const LIVE_LEAD_MS = 150
// Длительность перекрашивания «живых» элементов (theme-transition.css): оно должно успеть до конца волны.
const LIVE_FADE_MS = 500
// Должны совпадать с <meta name="theme-color"> в index.html и --bg-base в background.vue.
const THEME_COLOR: Record<Theme, string> = {light: '#e9e8ef', dark: '#07080d'}

/*
 * Кривая раскрытия. Площадь круга растёт как r², поэтому «ease-in-out по радиусу» даёт рывок:
 * волна долго стоит на месте, а потом за ~150 мс проносится через середину экрана.
 * Эта кривая почти равномерна по площади (новая тема «наливается» с постоянной скоростью),
 * откликается сразу после клика (~30 мс до видимого круга) и мягко дотягивается до углов.
 */
const EASING_POINTS = [0.25, 0.6, 0.7, 1] as const
const EASING = `cubic-bezier(${EASING_POINTS.join(', ')})`

/*
 * Мягкий край: маска — радиальный градиент, сплошной до SOLID от радиуса и прозрачный к краю.
 * Растушёвка пропорциональна радиусу: у кнопки край чёткий, к краям экрана — мягкий, как рассеянный свет.
 */
const SOLID = 0.86
const MASK_IMAGE = `radial-gradient(closest-side, #000 ${SOLID * 100}%, transparent 100%)`

interface Reveal {
	gen: number
	from: Theme
	to: Theme
	/** Куда пользователь хочет прийти сейчас; при повторном клике меняется и разворачивает волну. */
	target: Theme
	transition: ViewTransitionLike
	animation: Animation | null
	keepAlive: Animation | null
}

let generation = 0
let active: Reveal | null = null
let reducedTransition: ViewTransitionLike | null = null
let fadeTimer = 0
let liveMarks: LiveMark[] = []

export function getCurrentTheme(): Theme {
	// На сервере документа нет: отдаём светлую (клиентский инлайн-скрипт из index.html выставит нужную до отрисовки)
	if (typeof document === 'undefined') return 'light'
	return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Тема, к которой идёт интерфейс (во время разворота волны отличается от класса на <html>). */
export function getTargetTheme(): Theme {
	return active?.target ?? getCurrentTheme()
}

/** Гарантирует, что на <html> есть класс темы (на случай, если инлайн-скрипт из index.html не отработал). */
export function ensureThemeClass(fallback: Theme): void {
	const cl = document.documentElement.classList
	if (!cl.contains('light') && !cl.contains('dark')) applyThemeClass(fallback)
	else syncThemeColor(getCurrentTheme())
}

function syncThemeColor(theme: Theme): void {
	document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLOR[theme]))
}

function applyThemeClass(theme: Theme): void {
	const cl = document.documentElement.classList
	if (!cl.contains(theme) || cl.contains(theme === 'dark' ? 'light' : 'dark')) {
		cl.remove('light', 'dark')
		cl.add(theme)
	}
	syncThemeColor(theme)
}

function readStored(): Theme | null {
	try {
		const t = localStorage.getItem(STORAGE_KEY)
		return t === 'light' || t === 'dark' ? t : null
	} catch {
		return null
	}
}

function persist(theme: Theme): void {
	try {
		localStorage.setItem(STORAGE_KEY, theme)
	} catch {
		/* localStorage недоступен (приватный режим и т.п.) */
	}
}

/** Радиус круга, который из точки origin гарантированно накрывает весь экран (до дальнего угла). */
export function coverRadius(origin: Point, width: number, height: number): number {
	return Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y))
}

/** Длительность растёт с радиусом (телефон ~650 мс, большой монитор ~900 мс), чтобы скорость волны ощущалась одинаково. */
export function revealDuration(radius: number): number {
	return Math.round(Math.min(900, Math.max(650, 520 + radius * 0.22)))
}

// ---------- Кривая easing: прогресс <-> время ----------

function bezier(s: number, p1: number, p2: number): number {
	const k = 1 - s
	return 3 * k * k * s * p1 + 3 * k * s * s * p2 + s * s * s
}

function solve(target: number, p1: number, p2: number): number {
	let lo = 0
	let hi = 1
	for (let i = 0; i < 40; i++) {
		const mid = (lo + hi) / 2
		if (bezier(mid, p1, p2) < target) lo = mid
		else hi = mid
	}
	return (lo + hi) / 2
}

const [X1, Y1, X2, Y2] = EASING_POINTS

/** Доля пути (0..1), которую волна прошла к моменту t (доля времени 0..1). */
export function progressAtTime(t: number): number {
	return bezier(solve(t, X1, X2), Y1, Y2)
}

/** Обратная функция: в какой доле времени (0..1) волна достигнет доли пути p. */
export function timeAtProgress(p: number): number {
	return bezier(solve(p, Y1, Y2), X1, X2)
}

// ---------- «Живые» элементы ----------
//
// Во время View Transition старая страница — статичный снимок, поэтому всё, что на ней
// движется, замерзает до прихода волны. Элементы с data-theme-live выносятся в отдельные
// группы перехода: снимок «старого» для них скрыт (CSS), «новое» всегда живое — бегущие строки
// не останавливаются, а «таблетка» переключателя плавно едет. Цвета внутри меняются
// с задержкой по расстоянию до точки клика, т.е. ровно к моменту, когда волна доходит до элемента.

interface LiveMark {
	el: HTMLElement
	prevOpacity: string
}

function effectiveOpacity(el: HTMLElement): number {
	let value = 1
	for (let node: HTMLElement | null = el; node; node = node.parentElement) {
		value *= parseFloat(window.getComputedStyle(node).opacity) || 1
	}
	return value
}

function markLiveElements(origin: Point, radius: number, duration: number): LiveMark[] {
	const marks: LiveMark[] = []
	const usedNames = new Set<string>()

	document.querySelectorAll<HTMLElement>(LIVE_SELECTOR).forEach((el) => {
		const id = el.dataset.themeLive
		const rect = el.getBoundingClientRect()
		// view-transition-name должен быть уникальным, иначе браузер отменит весь переход
		if (!id || usedNames.has(id) || rect.width === 0 || rect.height === 0) return
		usedNames.add(id)

		const distance = Math.hypot(rect.left + rect.width / 2 - origin.x, rect.top + rect.height / 2 - origin.y)
		const delay = Math.max(0, Math.min(duration - LIVE_FADE_MS, timeAtProgress(Math.min(1, distance / radius)) * duration - LIVE_LEAD_MS))

		marks.push({el, prevOpacity: el.style.opacity})
		// Группа перехода не наследует opacity предков (у карточек он 0.85), поэтому переносим его на сам элемент.
		const opacity = effectiveOpacity(el)
		if (opacity < 1) el.style.opacity = String(opacity)
		el.style.setProperty('--theme-delay', `${Math.round(delay)}ms`)
		el.style.setProperty('view-transition-name', `live-${id}`)
	})

	return marks
}

function unmarkLiveElements(): void {
	for (const {el, prevOpacity} of liveMarks) {
		el.style.removeProperty('view-transition-name')
		el.style.removeProperty('--theme-delay')
		el.style.opacity = prevOpacity
	}
	liveMarks = []
}

// ---------- Смена темы ----------

/**
 * Меняет тему.
 *  1. View Transitions API: снимок старой страницы + «живая» новая, новая раскрывается из origin
 *     расширяющимся кругом с мягким краем. Повторный клик во время раскрытия плавно разворачивает волну.
 *  2. prefers-reduced-motion: короткий (180 мс) мягкий cross-fade без движения, без API — мгновенно.
 *  3. Без View Transitions API: плавное перекрашивание цветов через CSS transition (класс theme-fade).
 */
export function setTheme(theme: Theme, origin?: Point, options: SetThemeOptions = {}): Promise<void> {
	if (options.persist !== false) persist(theme)

	// Раскрытие ещё идёт: новый снимок поймал бы промежуточное состояние и экран «прыгнул» бы.
	// Вместо этого разворачиваем текущую волну туда, куда пользователь хочет теперь.
	if (active) {
		steer(active, theme)
		return active.transition.finished.catch(() => undefined)
	}

	if (theme === getCurrentTheme()) {
		applyThemeClass(theme)
		return Promise.resolve()
	}

	const html = document.documentElement
	const doc = document as DocumentWithViewTransitions
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

	if (typeof doc.startViewTransition !== 'function') {
		if (reduceMotion) {
			applyThemeClass(theme)
			return Promise.resolve()
		}
		html.classList.add('theme-fade')
		applyThemeClass(theme)
		window.clearTimeout(fadeTimer)
		fadeTimer = window.setTimeout(() => html.classList.remove('theme-fade'), FADE_MS + 50)
		return Promise.resolve()
	}

	if (reduceMotion) return crossFade(doc, theme)
	return reveal(doc, theme, origin ?? {x: window.innerWidth / 2, y: window.innerHeight / 2})
}

/** Повторный клик во время раскрытия: волна едет к новой цели с текущей позиции, без скачков. */
function steer(state: Reveal, theme: Theme): void {
	state.target = theme
	const anim = state.animation
	if (!anim) return // ещё не готово: направление выберется в reveal() после transition.ready
	anim.updatePlaybackRate(theme === state.to ? 1 : -1)
}

async function crossFade(doc: DocumentWithViewTransitions, theme: Theme): Promise<void> {
	const html = document.documentElement
	reducedTransition?.skipTransition()
	html.classList.add('theme-switching', 'theme-reduced')
	const transition = doc.startViewTransition!(() => applyThemeClass(theme))
	reducedTransition = transition
	try {
		await transition.finished
	} catch {
		/* прерван */
	} finally {
		if (reducedTransition === transition) {
			reducedTransition = null
			html.classList.remove('theme-switching', 'theme-reduced')
		}
	}
}

async function reveal(doc: DocumentWithViewTransitions, theme: Theme, origin: Point): Promise<void> {
	const html = document.documentElement
	const gen = ++generation
	const from = getCurrentTheme()
	const radius = coverRadius(origin, window.innerWidth, window.innerHeight)
	const duration = revealDuration(radius)

	// Всё это нужно выставить ДО startViewTransition: снимок «старой» страницы делается сразу после вызова.
	unmarkLiveElements()
	liveMarks = markLiveElements(origin, radius, duration)
	// theme-switching выключает обычные CSS-transition: иначе «живая» новая картинка начала бы
	// плавно перекрашиваться уже внутри раскрывающегося круга. theme-reveal включает маску круга.
	html.classList.add('theme-switching', 'theme-reveal')

	const transition = doc.startViewTransition!(() => applyThemeClass(theme))
	const state: Reveal = {gen, from, to: theme, target: theme, transition, animation: null, keepAlive: null}
	active = state
	html.addEventListener('click', forwardClick, true)

	try {
		await transition.ready

		// Маска (в отличие от clip-path) даёт мягкий край. Размер и позиция линейны по радиусу,
		// поэтому одна кривая easing ведёт обе величины и центр круга всё время остаётся в origin.
		const end = radius / SOLID
		const at = (r: number) => ({
			maskImage: MASK_IMAGE,
			maskSize: `${2 * r}px ${2 * r}px`,
			maskPosition: `${origin.x - r}px ${origin.y - r}px`,
		})
		const animation = html.animate([at(0), at(end)], {
			duration,
			easing: EASING,
			fill: 'both',
			pseudoElement: '::view-transition-new(root)',
		})
		state.animation = animation

		// Переход держится, пока жива хоть одна анимация псевдоэлементов. Длинная «пустая» анимация
		// не даёт ему закончиться само́му в момент, когда развёрнутая волна вернулась в 0 —
		// сначала мы возвращаем класс темы, и только потом убираем снимки (без кадра с чужой темой).
		state.keepAlive = html.animate({opacity: [1, 1]}, {duration: 60_000, pseudoElement: '::view-transition-image-pair(root)'})

		animation.onfinish = () => {
			if (active !== state) return
			active = null
			applyThemeClass(state.target)
			transition.skipTransition()
		}

		// Пользователь успел передумать до старта анимации.
		if (state.target !== state.to) animation.updatePlaybackRate(-1)

		await transition.finished
	} catch {
		/* переход прерван (skipTransition, resize, скрытая вкладка) или не удался */
	} finally {
		if (active === state) active = null
		// Снимков уже нет: освобождаем анимации (fill: both держал бы их в памяти).
		state.animation?.cancel()
		state.keepAlive?.cancel()
		if (generation === gen) {
			html.removeEventListener('click', forwardClick, true)
			// Итоговое состояние DOM всегда совпадает с последним выбором пользователя.
			applyThemeClass(state.target)
			// Принудительный пересчёт стилей, пока transition ещё выключены: иначе после разворота волны
			// браузер увидел бы смену темы и возврат transition в одном кадре и «перекрасил» бы всё заново.
			void html.offsetWidth
			html.classList.remove('theme-switching', 'theme-reveal')
			unmarkLiveElements()
		}
	}
}

/**
 * Во время View Transition браузер направляет все клики в <html> (снимки лежат поверх страницы),
 * и повторное нажатие на переключатель терялось бы. Пока идёт раскрытие, находим кнопку
 * переключателя под точкой клика (геометрия живой страницы не меняется) и нажимаем её.
 */
function forwardClick(e: MouseEvent): void {
	if (!active || e.target !== document.documentElement) return
	for (const label of document.querySelectorAll<HTMLLabelElement>('[data-theme-live] label[for]')) {
		const r = label.getBoundingClientRect()
		if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
			label.click()
			return
		}
	}
}

/**
 * Следит за сменой темы извне: системная тема (если пользователь сам не выбирал)
 * и выбор в другой вкладке. Возвращает функцию отписки.
 */
export function watchExternalTheme(onChange: (theme: Theme) => void): () => void {
	const media = window.matchMedia('(prefers-color-scheme: dark)')
	const onSystem = (e: MediaQueryListEvent) => {
		if (!readStored()) onChange(e.matches ? 'dark' : 'light')
	}
	const onStorage = (e: StorageEvent) => {
		if (e.key !== STORAGE_KEY) return
		if (e.newValue === 'light' || e.newValue === 'dark') onChange(e.newValue)
	}
	media.addEventListener('change', onSystem)
	window.addEventListener('storage', onStorage)
	return () => {
		media.removeEventListener('change', onSystem)
		window.removeEventListener('storage', onStorage)
	}
}
