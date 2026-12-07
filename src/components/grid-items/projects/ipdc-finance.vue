<script lang="ts" setup>

import Project from "@/components/grid-items/projects/project.vue";

const technologies: string[] = ['Solo Project', 'HTML', 'CSS', 'Bootstrap']
const link = 'https://github.com/Lux1177/IPDC_project'

</script>

<template>
	<Project :project-link="link" :technologies="technologies" project-name="IPDC Finance">
		<img alt="IPDC Finance home page" class="w-full h-full object-cover" decoding="async" height="777" loading="lazy" src="@/assets/img/ipdc-finance.webp" width="1200">
	</Project>
</template>

<style scoped>

</style>