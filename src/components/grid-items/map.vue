<script lang="ts" setup></script>

<template>

	<!-- Обе карты лежат друг на друге и всегда в раскладке (а не display:none), поэтому ленивая загрузка
	     подтягивает и вторую: при смене темы она уже готова, и волна не открывает пустую карточку. -->
	<div class="relative w-full h-full">
		<img alt="Map" class="map-img dark:opacity-0" decoding="async" height="469" loading="lazy" src="@/assets/img/light-map.webp" width="589"/>
		<img alt="" aria-hidden="true" class="map-img opacity-0 dark:opacity-100" decoding="async" height="475" loading="lazy" src="@/assets/img/dark-map.webp"
		     width="588"/>
		<div class="map-tint"/>
	</div>

</template>

<style scoped>

.map-img {
	@apply absolute inset-0 w-full h-full object-cover;
}

</style>
