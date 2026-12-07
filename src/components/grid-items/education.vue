<script lang="ts" setup>

interface IEducation {
	type: string;
	where: string;
	date: string;
}

const educations: IEducation[] = [
	{
		type: 'Full-Stack Python',
		where: 'Bobir Akilkhanov Academy',
		date: '2021 - 2022'
	},
	{
		type: 'Full-Stack',
		where: 'Kadirov Dev',
		date: '2023 - 2024'
	},
	{
		type: 'Web Development',
		where: 'HTMLLessons.io',
		date: '2024 - Present'
	},
	{
		type: 'NuxtJs Development',
		where: 'Online',
		date: '2024 - Present'
	}
]

</script>

<template>
	<div class="education flex flex-col h-full w-full py-7 px-8 text-ink dark:text-wh">
		<div class="uppercase mb-4">
			<p class="mb-1.5 label-muted text-[#706e8b] font-semibold text-[0.78rem] tracking-wide max-sm:text-lg max-sm:mb-2">3 years
				of</p>
			<p class="font-semibold text-xl tracking-tight">Education experience</p>
		</div>
		<div class="education-list font-semibold">
			<div v-for="item in educations" :key="item.type + item.date" class="education-row">
				<div
					class="course-title">
					{{ item.type }}
				</div>
				<div class="flex flex-col items-end justify-center max-sm:items-start">
					<p class="mb-1 text-right max-sm:text-left dark:text-wh/90 text-ink/90 max-sm:text-lg max-sm:font-medium">{{
							item.where
						}}</p>
					<p class="text-sm dark:text-gray-300/70 font-medium text-ink/60 max-sm:text-base">{{ item.date }}</p>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped>
.education {
	container-type: inline-size;
}

.education-list {
	flex: 1;
	display: grid;
	grid-template-rows: repeat(4, 1fr);
	gap: 0.75rem;
}

.education-row {
	display: grid;
	grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
	align-items: center;
	gap: 0.75rem;
}

.course-title {
	font-size: clamp(1.25rem, 6cqi, 2.5rem);
	line-height: 1.12;
}

@media (max-width: 639px) {
	.education-row {
		grid-template-columns: 1fr;
		align-content: center;
		gap: 0.375rem;
	}
}


</style>