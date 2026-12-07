<script lang="ts" setup>
import {useNavbarStateStore} from "@/store/navbar";
import {onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useSpotlight} from "@/utils/spotlight";

const tab = ref('all')
const root = ref<HTMLElement | null>(null)
const {onPointerMove, dispose} = useSpotlight(root)

// Геометрия «плавающей» подложки выбранного таба
const indicator = ref({x: 0, y: 0, w: 0, h: 0})
const measured = ref(false)   // пока не измерили, подложка скрыта
const animated = ref(false)   // анимацию включаем только после первой отрисовки

function updateIndicator() {
	const active = root.value?.querySelector<HTMLElement>('input:checked + label')
	if (!active) return
	indicator.value = {x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight}
	measured.value = true
}

watch(tab, () => {
	useNavbarStateStore().set(tab.value)
}, {flush: 'post'})

// flush: 'post', чтобы :checked уже обновился в DOM
watch(tab, updateIndicator, {flush: 'post'})

let observer: ResizeObserver | undefined

onMounted(() => {
	updateIndicator()
	// Включаем transition только после того, как подложка встала на место без анимации
	requestAnimationFrame(() => animated.value = true)

	// Пересчёт при смене размера (поворот экрана, масштаб) и после загрузки шрифта
	if (root.value && 'ResizeObserver' in window) {
		observer = new ResizeObserver(updateIndicator)
		observer.observe(root.value)
	}
	document.fonts?.ready.then(updateIndicator)
})

onBeforeUnmount(() => {
	observer?.disconnect()
	dispose()
})

</script>

<template>
	<nav class="flex items-center justify-center py-16 text-sm tabs">
		<div
			ref="root"
			aria-label="Sections" class="tabs-pill" role="radiogroup"
			@pointerenter="onPointerMove" @pointermove="onPointerMove">
			<span
				:class="{animated}"
				:style="{
					width: indicator.w + 'px',
					height: indicator.h + 'px',
					top: indicator.y + 'px',
					transform: `translateX(${indicator.x}px)`,
					visibility: measured ? 'visible' : 'hidden',
				}"
				aria-hidden="true"
				class="indicator"/>
			<input id="all" v-model="tab" class="sr-only" name="tab" type="radio" value="all">
			<label class="navbar-link" for="all">All</label>
			<input id="about" v-model="tab" class="sr-only" name="tab" type="radio" value="about">
			<label class="navbar-link" for="about">About</label>
			<input id="work" v-model="tab" class="sr-only" name="tab" type="radio" value="work">
			<label class="navbar-link" for="work">Work</label>
		</div>
	</nav>
</template>

<style scoped>

/* Стеклянная «капсула» таба */
.tabs-pill {
	position: relative;
	display: flex;
	padding: 0.3rem;
	overflow: hidden;
	border-radius: 9999px;
	background: var(--tabs-fill);
	border: 1px solid var(--tabs-border);
	box-shadow: var(--tabs-shadow);
	-webkit-backdrop-filter: blur(18px) saturate(1.5);
	backdrop-filter: blur(18px) saturate(1.5);
}

/* Свет под курсором, как у карточек */
.tabs-pill::before {
	content: '';
	position: absolute;
	inset: 0;
	pointer-events: none;
	background: radial-gradient(120px circle at var(--sx, 50%) var(--sy, 50%), var(--card-spot), transparent 70%),
	radial-gradient(260px circle at var(--sx, 50%) var(--sy, 50%), var(--card-spot-tint), transparent 70%);
	opacity: 0;
	transition: opacity 0.35s ease;
}

.tabs-pill:hover::before {
	opacity: 1;
}

.navbar-link {
	@apply px-8 py-2 rounded-full font-medium relative z-10 border border-transparent;
	color: var(--tab-idle);
	transition: color 0.3s ease;
}

.navbar-link:hover {
	color: var(--tab-hover);
}

input[type=radio]:checked + label {
	color: var(--tab-active);
}

/* Подложка выбранного таба: «приподнятая» таблетка, двигается и меняет ширину при переключении */
.indicator {
	position: absolute;
	left: 0;
	border-radius: 9999px;
	background: var(--pill-fill);
	border: 1px solid var(--pill-border);
	box-shadow: var(--pill-shadow);
	will-change: transform, width;
}

.indicator.animated {
	transition: transform 0.5s cubic-bezier(0.34, 1.2, 0.64, 1),
	width 0.5s cubic-bezier(0.34, 1.2, 0.64, 1);
}

input[type=radio]:focus-visible + label {
	@apply ring-2 ring-inset ring-sky-500;
}

@media (prefers-reduced-motion: reduce) {
	.indicator.animated,
	.tabs-pill::before {
		transition: none;
	}
}

</style>
