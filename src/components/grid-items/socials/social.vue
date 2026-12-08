<script lang="ts" setup>

import {Icon} from "@iconify/vue/offline";

defineProps({
	link: {
		type: String,
		required: true,
	},
	icon: {
		type: String,
		required: true,
	},
	label: {
		type: String,
		required: true,
	}
})

</script>

<template>

	<div class="h-full w-full flex items-center py-6 px-8">
		<NuxtLink external :aria-label="label" :to="link"
		   class="mx-auto transition-colors duration-300 dark:text-[#c7c8ca] dark:hover:text-white text-ink
				hover:text-ink w-full h-full flex justify-center items-center"
		   rel="noopener noreferrer" target="_blank">
			<Icon :icon="icon"
			      class="h-[135%] w-[135%] 2xl:h-full 2xl:w-full xl:h-full xl:w-full md:h-full md:w-full sm:h-full sm:w-full max-sm:w-full max-sm:h-full"/>
		</NuxtLink>
	</div>

</template>

<style scoped>

</style>