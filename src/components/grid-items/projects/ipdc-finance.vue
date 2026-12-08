<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['Solo Project', 'HTML', 'CSS', 'Bootstrap']
const link = 'https://github.com/Lux1177/IPDC_project'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="IPDC Finance">
		<NuxtImg preset="project" alt="IPDC Finance home page" class="w-full h-full object-cover" decoding="async" loading="lazy" src="/img/ipdc-finance.webp" />
	</Project>
</template>

<style scoped>

</style>