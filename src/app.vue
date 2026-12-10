<script lang="ts" setup>
import type {PortfolioTab} from "@/layout/config"

import './icons'
import Background from "@/components/background.vue";
import Navbar from "@/components/Navbar.vue";
import Grid from "@/components/grid.vue";
import Cursor from "@/components/cursor.vue";
import { ref } from 'vue'
import {useMediaQuery} from '@vueuse/core'

const tab = ref<PortfolioTab>('all')
// На тач-экранах перетаскивание мешает скроллу, поэтому выключено.
const isTouchPointer = useMediaQuery('(pointer: coarse)')

</script>

<template>

	<div class="overflow-hidden min-h-max">
		<Background/>
		<ClientOnly>
			<Cursor/>
		</ClientOnly>
		<Navbar v-model="tab"/>
		<div class="h-auto mb-36 pb-36 mx-auto 2xl:w-[70%] xl:w-[85%] lg:w-[90%] md:w-[95%] sm:w-[95%]">
			<Grid :draggable="!isTouchPointer" :tab="tab"/>
		</div>
	</div>

</template>

<style>

* {
	font-family: 'Montserrat Variable', 'Roboto Condensed', sans-serif;
}


body::-webkit-scrollbar {
	display: none;
}

body {
	scroll-behavior: smooth;
}

@media (prefers-reduced-motion: reduce) {
	body {
		scroll-behavior: auto;
	}
}

#__nuxt {
	position: relative;
}
</style>
