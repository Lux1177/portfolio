<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['VueJs', 'Axios', 'Pinia', 'Vue-Router', 'TailwindCSS', 'PHP', 'Symfony']
const link = 'https://github.com/Lux1177/book-front'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="E-Book website with Back-end"
	         project-src="Team Project - Online course" project-src-icon="fluent:people-team-28-regular">
		<NuxtImg preset="project" alt="E-Book home page" class="w-full h-full object-cover" decoding="async" loading="lazy" src="/img/e-book.webp" />
	</Project>
</template>

<style scoped>

</style>