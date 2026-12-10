<template>
	<div :class="{ 'marquee--ready': isMounted }" class="marquee">
		<div
			:class="{ reverse: isReversed }"
			:style="{ animationDuration: animationSpeed }"
			class="marquee__content">
			<slot></slot>
		</div>
		<!-- The looping copy is purely visual: it is added after hydration to keep it out of the prerendered HTML,
		     and both copies start animating in the same frame so the loop stays seamless. -->
		<div
			v-if="isMounted"
			:class="{ reverse: isReversed }"
			:style="{ animationDuration: animationSpeed }"
			aria-hidden="true"
			class="marquee__content">
			<slot></slot>
		</div>
	</div>
</template>

<script lang="ts" setup>
import {computed, onMounted, ref, type ComputedRef} from 'vue';

const props = defineProps({
	speed: {
		type: Number,
		default: 10,
	},
	reverse: {
		type: Boolean,
		default: false,
	},
});

const animationSpeed: ComputedRef<string> = computed(() => `${props.speed}s`);
const isReversed: ComputedRef<boolean> = computed(() => props.reverse);
const isMounted = ref(false);

onMounted(() => {
	isMounted.value = true;
});

</script>

<style>
.marquee {
	@apply flex items-center justify-start overflow-hidden relative w-full min-w-0;
	--gap: 0.5rem;
	gap: var(--gap);
}

.marquee__content {
	@apply flex justify-around w-max min-w-full shrink-0;
	animation: scroll linear infinite;
	gap: var(--gap);
}

.marquee:not(.marquee--ready) .marquee__content {
	animation-play-state: paused;
}

.marquee__item {
	@apply whitespace-nowrap;
}

@keyframes scroll {
	from {
		transform: translateX(0);
	}

	to {
		transform: translateX(calc(-100% - var(--gap)));
	}
}

.marquee__content.reverse {
	animation: scrollReverse linear infinite;
}

@media (prefers-reduced-motion: reduce) {
	.marquee__content {
		animation: none;
	}
}

@keyframes scrollReverse {
	from {
		transform: translateX(calc(-100% - var(--gap)));
	}

	to {
		transform: translateX(0);
	}
}
</style>
