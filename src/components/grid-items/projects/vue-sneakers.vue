<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['Solo Project', 'VueJs', 'TailwindCSS', 'Vue-Router', 'Axios', 'Pinia']
const link = 'https://github.com/Lux1177/vue-sneakers'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="Sneakers Shop">
		<NuxtImg preset="project" alt="Vue Sneakers shop home page" class="w-full h-full object-cover" decoding="async" loading="lazy" src="/img/vue-sneakers.webp" />
	</Project>
</template>

<style scoped>

</style>