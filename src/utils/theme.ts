export type Theme = 'light' | 'dark'

export interface SetThemeOptions {
	/** Сохранять ли выбор в localStorage (false для смены, пришедшей из системы или другой вкладки). */
	persist?: boolean
}

const STORAGE_KEY = 'theme'
const THEME_COLOR: Record<Theme, string> = {light: '#e9e8ef', dark: '#07080d'}

export function getCurrentTheme(): Theme {
	// На сервере документа нет: отдаём светлую (клиентский инлайн-скрипт из nuxt.config.ts выставит нужную до отрисовки)
	if (typeof document === 'undefined') return 'light'
	return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Гарантирует, что на <html> есть класс темы (на случай, если инлайн-скрипт из nuxt.config.ts не отработал). */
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

export function setTheme(theme: Theme, options: SetThemeOptions = {}): void {
	if (options.persist !== false) persist(theme)
	applyThemeClass(theme)
}

/** Synchronize system and cross-tab changes. */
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
