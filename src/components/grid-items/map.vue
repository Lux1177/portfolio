<script lang="ts" setup></script>

<template>

	<!-- Обе карты лежат друг на друге и всегда в раскладке (а не display:none), поэтому ленивая загрузка
	     подтягивает и вторую: при смене темы она уже готова, и волна не открывает пустую карточку. -->
	<div class="relative w-full h-full">
		<NuxtImg preset="map" alt="Map" class="map-img dark:opacity-0" decoding="async" loading="lazy" src="/img/light-map.webp" />
		<NuxtImg preset="map" alt="" aria-hidden="true" class="map-img opacity-0 dark:opacity-100" decoding="async" loading="lazy" src="/img/dark-map.webp" />
		<div class="map-tint"/>
	</div>

</template>

<style scoped>

.map-img {
	@apply absolute inset-0 w-full h-full object-cover;
}

</style>
