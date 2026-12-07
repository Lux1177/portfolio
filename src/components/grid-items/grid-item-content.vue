<script lang="ts" setup>
import {onBeforeUnmount, ref} from "vue";
import {useSpotlight} from "@/utils/spotlight";

const el = ref<HTMLElement | null>(null)
const {onPointerMove, dispose} = useSpotlight(el)

onBeforeUnmount(dispose)
</script>

<template>

	<div ref="el" class="grid-item-content" @pointerenter="onPointerMove" @pointermove="onPointerMove">
		<div class="gic-body">
			<slot></slot>
		</div>
	</div>

</template>

<style scoped>

/* Стеклянная карточка: градиентная заливка, световая кромка сверху, мягкая тень снизу (тень на .dg-item, см. grid.vue) */
.grid-item-content {
	position: relative;
	width: 100%;
	height: 100%;
	overflow: hidden;
	border-radius: 1.6rem;
	background: linear-gradient(155deg, var(--glass-top), var(--glass-mid) 55%, var(--glass-bottom));
	border: 1px solid var(--card-border);
	box-shadow: var(--card-inset);
	/* Появление при загрузке: карточки всплывают по очереди (--order задаёт сетка) */
	animation: gic-in 0.85s cubic-bezier(0.22, 1, 0.36, 1) backwards;
	animation-delay: calc(var(--order, 0) * 40ms);
}

.gic-body {
	position: relative;
	z-index: 1;
	width: 100%;
	height: 100%;
}

/* Свет под курсором: лежит ПОД содержимым, поэтому текст не выцветает */
.grid-item-content::before {
	content: '';
	position: absolute;
	inset: 0;
	z-index: 0;
	pointer-events: none;
	background: radial-gradient(180px circle at var(--sx, 50%) var(--sy, 30%), var(--card-spot), transparent 70%),
	radial-gradient(420px circle at var(--sx, 50%) var(--sy, 30%), var(--card-spot-tint), transparent 70%);
	opacity: 0;
	transition: opacity 0.35s ease;
}

/* Светящаяся рамка: градиентный контур, проявляется только возле курсора */
.grid-item-content::after {
	content: '';
	position: absolute;
	inset: -1px;
	z-index: 2;
	pointer-events: none;
	border-radius: inherit;
	padding: 1px;
	background: radial-gradient(240px circle at var(--sx, 50%) var(--sy, 30%), var(--card-ring), transparent 65%);
	-webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
	-webkit-mask-composite: xor;
	mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
	opacity: 0;
	transition: opacity 0.35s ease;
}

.grid-item-content:hover::before,
.grid-item-content:hover::after {
	opacity: 1;
}

@keyframes gic-in {
	from {
		opacity: 0;
		transform: translateY(14px) scale(0.985);
	}
}

@media (prefers-reduced-motion: reduce) {
	.grid-item-content {
		animation: none;
	}

	.grid-item-content::before,
	.grid-item-content::after {
		transition: none;
	}
}

</style>
