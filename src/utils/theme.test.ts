import {afterEach, expect, it, vi} from 'vitest'
import {getCurrentTheme, setTheme} from './theme'

afterEach(() => vi.unstubAllGlobals())

function mockPage() {
	const classes = new Set(['light'])
	const setItem = vi.fn()
	const setAttribute = vi.fn()
	vi.stubGlobal('localStorage', {setItem})
	vi.stubGlobal('document', {
		documentElement: {classList: {
			contains: (name: string) => classes.has(name),
			remove: (...names: string[]) => names.forEach(name => classes.delete(name)),
			add: (name: string) => classes.add(name),
		}},
		querySelectorAll: () => [{setAttribute}],
	})
	return {classes, setItem, setAttribute}
}

it('applies and persists the latest choice even on immediate reversal', () => {
	const {classes, setItem, setAttribute} = mockPage()
	setTheme('dark')
	expect(getCurrentTheme()).toBe('dark')
	setTheme('light')
	expect([...classes]).toEqual(['light'])
	expect(setItem).toHaveBeenLastCalledWith('theme', 'light')
	expect(setAttribute).toHaveBeenLastCalledWith('content', '#e9e8ef')
})

it('applies external changes without persisting them again', () => {
	const {setItem} = mockPage()
	setTheme('dark', {persist: false})
	expect(getCurrentTheme()).toBe('dark')
	expect(setItem).not.toHaveBeenCalled()
})
