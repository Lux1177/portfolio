<script lang="ts" setup>
import type {PortfolioTab} from "@/layout/config"

import {DragGrid} from "@/lib/drag-grid";
import GridItemContent from "@/components/grid-items/grid-item-content.vue";
import {GRID_OPTIONS} from "@/layout/config";
import {tiles} from "@/layout/tiles";

defineProps<{
	/** Текущая вкладка: all | about | work */
	tab: PortfolioTab,
	draggable: boolean,
}>()

</script>

<template>
	<DragGrid :draggable="draggable" :options="GRID_OPTIONS" :tab="tab" :tiles="tiles">
		<template #default="{ tile }">
			<grid-item-content>
				<component :is="tile.component"/>
			</grid-item-content>
		</template>
	</DragGrid>
</template>

<style scoped>

/* Внешний слой карточки: размытие того, что под ней (фон страницы), радиус и тень. Заливка и рамка в grid-item-content. */
:deep(.dg-item) {
	-webkit-backdrop-filter: blur(10px) saturate(1.25);
	backdrop-filter: blur(10px) saturate(1.25);
	border-radius: 1.6rem;
	background: transparent;
	box-shadow: var(--card-shadow);
	transition: box-shadow 0.35s ease;
}

:deep(.dg-item:hover) {
	box-shadow: var(--card-shadow-hover);
}

:deep(.dg-item.is-dragging),
:deep(.dg-item.is-grabbed) {
	box-shadow: var(--card-shadow-drag);
}

</style>
