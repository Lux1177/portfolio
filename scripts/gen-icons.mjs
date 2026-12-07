/**
 * Генерирует src/icons-bundle.ts: офлайн-данные только тех иконок Iconify,
 * которые реально используются в src/. Благодаря этому @iconify/vue не ходит
 * за иконками на api.iconify.design во время работы сайта.
 *
 * Запуск после добавления/смены иконок:
 *   npm i --no-save @iconify/utils @iconify-json/<prefix> ...   (по нужным префиксам)
 *   node scripts/gen-icons.mjs
 */
import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {getIcons} from '@iconify/utils'

const require = createRequire(import.meta.url)
const SRC = new URL('../src', import.meta.url).pathname
const NAME_RE = /['"]([a-z0-9-]+):([a-z0-9-]+)['"]/g
// префиксы Tailwind-вариантов, которые выглядят как "prefix:name"
const IGNORE = new Set(['dark', 'max', 'hover', 'sm', 'md', 'lg', 'xl', '2xl', 'after', 'focus', 'focus-visible', 'from', 'to'])

function walk(dir, out = []) {
	for (const f of readdirSync(dir)) {
		const p = join(dir, f)
		if (statSync(p).isDirectory()) walk(p, out)
		else if (/\.(vue|ts)$/.test(f) && !f.startsWith('icons-bundle')) out.push(p)
	}
	return out
}

const used = {}
for (const file of walk(SRC)) {
	for (const [, prefix, name] of readFileSync(file, 'utf8').matchAll(NAME_RE)) {
		if (IGNORE.has(prefix)) continue
		;(used[prefix] ??= new Set()).add(name)
	}
}

const collections = []
for (const [prefix, names] of Object.entries(used).sort()) {
	const set = require(`@iconify-json/${prefix}/icons.json`)
	const data = getIcons(set, [...names].sort())
	if (!data) throw new Error(`Нет данных для ${prefix}`)
	const missing = [...names].filter((n) => !data.icons[n] && !(data.aliases && data.aliases[n]))
	if (missing.length) throw new Error(`Не найдены иконки ${prefix}: ${missing.join(', ')}`)
	collections.push(data)
}

const body = '// АВТО-ГЕНЕРАЦИЯ: node scripts/gen-icons.mjs — не редактировать вручную\n' +
	'import type {IconifyJSON} from \'@iconify/vue\'\n\n' +
	'export const collections: IconifyJSON[] = ' + JSON.stringify(collections) + '\n'
writeFileSync(join(SRC, 'icons-bundle.ts'), body)
console.log('Иконок:', Object.values(used).reduce((a, s) => a + s.size, 0), '| файл:', body.length, 'байт')
