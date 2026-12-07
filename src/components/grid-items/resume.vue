<script lang="ts" setup>
import { Icon } from '@iconify/vue'
</script>

<template>
	<div
		class="h-full flex justify-between items-center px-7 text-[#828585] tracking-tighter pt-1.5"
	>
		<div class="flex flex-col gap-[0.2rem] mb-1 max-sm:gap-3">
			<p class="text-[0.8rem] dark:text-[#515254] font-semibold">CV</p>
			<h2 class="font-semibold text-ink text-2xl dark:text-[#e1e2e3]">
				RESUME
			</h2>
		</div>
		<div class="flex gap-8 max-sm:gap-3">
			<a aria-label="Download CV (PDF)" download href="/CV.pdf">
				<Icon class="icon" icon="hugeicons:inbox-download" />
			</a>
			<a aria-label="Open CV (PDF)" href="/CV.pdf" rel="noopener noreferrer" target="_blank">
				<Icon class="icon" icon="ph:eye" />
			</a>
		</div>
	</div>
</template>

<style scoped>
.icon {
	@apply max-sm:w-12 max-sm:h-12 w-10 h-10 hover:text-ink transition-colors duration-200 dark:text-[#87888c] dark:hover:text-[#e1e2e3];
}
</style>
