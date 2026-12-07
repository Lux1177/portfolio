<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['PHP', 'Symfony', 'Docker', 'Api-Platform', 'Lexik-JWT', 'MySQL']
const link = 'https://github.com/Lux1177/api-starter-kit'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="Symfony Starter-kit">
		<img alt="Api Starter Swagger" class="w-full h-full object-cover" decoding="async" height="745" loading="lazy" src="@/assets/img/api-starter-kit.webp" width="1200">
	</Project>
</template>

<style scoped>

</style>