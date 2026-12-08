<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['PHP', 'Symfony', 'Docker', 'Api-Platform', 'Lexik-JWT', 'MySQL']
const link = 'https://github.com/Lux1177/api-starter-kit'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="Symfony Starter-kit">
		<NuxtImg preset="project" alt="Api Starter Swagger" class="w-full h-full object-cover" decoding="async" loading="lazy" src="/img/api-starter-kit.webp" />
	</Project>
</template>

<style scoped>

</style>