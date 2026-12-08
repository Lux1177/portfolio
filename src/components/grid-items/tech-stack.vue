<script lang="ts" setup>
import Slider from "@/components/grid-items/slider.vue";
import {techs} from "@/components/grid-items/techs"
import {Icon} from "@iconify/vue/offline";

</script>

<template>

	<div class="mx-7">

		<div class="slider-container">
			<Slider :speed="67">
				<span v-for="tech in techs" :key="tech.name" class="tech-icon-container">
					<Icon :icon="tech.icon" class="tech-icon"/>
				</span>
			</Slider>
		</div>

		<div class="uppercase font-semibold">
			<p class="text-[#737777] text-sm mb-1 max-sm:text-base">Tech Stack</p>
			<p class="text-2xl flex gap-1.5 dark:text-wh max-sm:text-4xl">I use <span class="flex items-center text-red-600"><Icon
				icon="mdi:cards-heart"/></span>
			</p>
		</div>

	</div>

</template>

<style scoped>

.slider-container {
	@apply mt-10 mb-12 overflow-hidden;
	-webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
	mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
}

.slider-container :deep(.marquee) {
	padding-block: 1rem;
}

.tech-icon-container {
	@apply p-3 flex justify-center items-center rounded-2xl mx-1;
	background: var(--tile-fill);
	border: 1px solid var(--tile-border);
	box-shadow: var(--tile-shadow);
}

.tech-icon {
	@apply w-12 h-12 max-sm:w-14 max-sm:h-14;
}

</style>