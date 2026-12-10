<script lang="ts" setup>
import {Icon} from '@iconify/vue/offline';
import {onBeforeUnmount, onMounted, ref} from 'vue';
import {ensureThemeClass, getCurrentTheme, setTheme, type Theme, watchExternalTheme} from '@/utils/theme';

// HTML пререндерится без знания темы пользователя, поэтому стартуем со 'light' и на сервере, и на клиенте
// (иначе расхождение при гидрации). Реальную тему инлайн-скрипт из nuxt.config.ts уже выставил на <html>
// до отрисовки: подложка и цвета ниже завязаны на html.dark, а состояние радиокнопок синхронизируем в onMounted.
const theme = ref<Theme>('light')
let stopWatching: (() => void) | undefined

function select(value: Theme) {
	if (theme.value === value) return
	theme.value = value
	setTheme(value)
}

onMounted(() => {
	theme.value = getCurrentTheme()
	ensureThemeClass(theme.value)
	// Системная тема / другая вкладка: UI, DOM и localStorage остаются синхронными.
	stopWatching = watchExternalTheme((value) => {
		if (theme.value === value) return
		theme.value = value
		setTheme(value, {persist: false})
	})
})

onBeforeUnmount(() => stopWatching?.())

</script>

<template>

	<div aria-label="Color theme" class="theme-toggle cursor-pointer h-full w-full flex items-center p-[0.3rem]"
	     role="radiogroup">
		<input id="light-theme" :checked="theme === 'light'" class="sr-only" name="theme" type="radio" value="light"
		       @change="select('light')">
		<label aria-label="Light theme" class="tpill tpill-light" for="light-theme">
			<Icon class="icon" icon="lucide:sun"/>
		</label>
		<input id="dark-theme" :checked="theme === 'dark'" class="sr-only" name="theme" type="radio" value="dark"
		       @change="select('dark')">
		<label aria-label="Dark theme" class="tpill tpill-dark" for="dark-theme">
			<Icon class="icon" icon="hugeicons:gibbous-moon"/>
		</label>
		<!-- Подложка выбранной темы: одна «таблетка», которая переезжает между кнопками -->
		<span aria-hidden="true" class="tpill-indicator"/>
	</div>

</template>

<style scoped>

.theme-toggle {
	position: relative;
	/* Повторяет скругление карточки: во время смены темы переключатель рисуется отдельным слоем
	   (см. src/utils/theme.ts), и тень «таблетки» не должна вылезать за карточку. */
	overflow: hidden;
	border-radius: calc(1.6rem - 1px);
}

.icon {
	@apply w-12 h-12;
}

.tpill {
	position: relative;
	z-index: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 100%;
	border-radius: 1.5rem;
	color: var(--tab-idle);
	transition: color 0.18s ease;
}

.tpill:hover {
	color: var(--tab-hover);
}

/* Активная кнопка по классу темы на <html>, а не по :checked: так верно уже в пререндеренном HTML */
html:not(.dark) .tpill-light,
html.dark .tpill-dark {
	color: var(--tab-active);
}

input[type=radio]:focus-visible + label {
	@apply ring-2 ring-inset ring-sky-500;
}


.tpill-indicator {
	position: absolute;
	top: 0.3rem;
	bottom: 0.3rem;
	left: 0.3rem;
	width: calc(50% - 0.3rem);
	border-radius: 1.5rem;
	border: 1px solid var(--pill-border);
	background: var(--pill-fill);
	box-shadow: var(--pill-shadow);
	pointer-events: none;
	/* Та же пружинистая кривая, что у подложки табов в Navbar.vue */
	transition: transform 0.5s cubic-bezier(0.34, 1.2, 0.64, 1);
}

html.dark .tpill-indicator {
	transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
	.tpill, .tpill-indicator {
		transition: none;
	}
}

</style>
