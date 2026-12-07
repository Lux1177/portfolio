<script lang="ts" setup>
import {Icon} from '@iconify/vue';
import {onBeforeUnmount, onMounted, type Ref, ref} from 'vue';
import {ensureThemeClass, getTargetTheme, setTheme, type Theme, watchExternalTheme} from '@/utils/theme';

// Начальная тема уже выставлена инлайн-скриптом в index.html (до отрисовки),
// поэтому здесь просто читаем текущее состояние <html>.
const theme: Ref<Theme> = ref(getTargetTheme())
const root = ref<HTMLElement | null>(null)
// Анимация значков включается только после первого переключения (не играет при загрузке страницы).
const touched = ref(false)

let stopWatching: (() => void) | undefined

function labelCenter(value: Theme) {
	const rect = root.value?.querySelector(`label[for="${value}-theme"]`)?.getBoundingClientRect()
	return rect && rect.width > 0 ? {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2} : undefined
}

// Волна расходится из центра выбранной кнопки: работает и для мыши, и для тача, и для клавиатуры.
function select(value: Theme) {
	if (theme.value === value) return
	theme.value = value
	touched.value = true
	setTheme(value, labelCenter(value))
}

onMounted(() => {
	ensureThemeClass(theme.value)
	// Системная тема / другая вкладка: UI, DOM и localStorage остаются синхронными.
	stopWatching = watchExternalTheme((value) => {
		if (theme.value === value) return
		theme.value = value
		touched.value = true
		setTheme(value, labelCenter(value), {persist: false})
	})
})

onBeforeUnmount(() => stopWatching?.())

</script>

<template>

	<div ref="root" :class="{touched}" aria-label="Color theme" class="theme-toggle cursor-pointer h-full w-full flex items-center p-[0.3rem]"
	     data-theme-live="toggle" role="radiogroup">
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
	transition: color 0.3s ease;
}

.tpill:hover {
	color: var(--tab-hover);
}

input[type=radio]:checked + .tpill {
	color: var(--tab-active);
}

input[type=radio]:focus-visible + label {
	@apply ring-2 ring-inset ring-sky-500;
}

/* Подложка следует за :checked, т.е. за выбором пользователя, а не за классом <html>:
   реагирует мгновенно и сразу едет обратно, если волну развернули повторным кликом. */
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

#dark-theme:checked ~ .tpill-indicator {
	transform: translateX(100%);
}

@media (prefers-reduced-motion: no-preference) {
	/* Новый значок «проворачивается» на место; солнце — лучами, луна — покачиванием. */
	.touched #light-theme:checked + .tpill .icon {
		animation: sun-in 0.7s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.touched #dark-theme:checked + .tpill .icon {
		animation: moon-in 0.7s cubic-bezier(0.22, 1, 0.36, 1);
	}
}

@media (prefers-reduced-motion: reduce) {
	.tpill-indicator {
		transition: none;
	}
}

@keyframes sun-in {
	from {
		transform: rotate(-90deg) scale(0.6);
		opacity: 0.4;
	}
}

@keyframes moon-in {
	from {
		transform: rotate(45deg) scale(0.6);
		opacity: 0.4;
	}
}

</style>
