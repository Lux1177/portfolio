<template>
	<section class="profile" aria-labelledby="profile-name">
		<header class="profile-meta">
			<NuxtImg preset="portrait" alt="" class="profile-avatar" fetchpriority="high"
			         decoding="async" src="/img/hello.webp" />
			<p>Tashkent, Uzbekistan</p>
		</header>
		<div class="profile-intro">
			<h1 id="profile-name" class="name-title">Umarjon Alimdjanov</h1>
			<p class="profile-role">Web developer</p>
		</div>
		<p class="profile-summary">I build interactive interfaces with Vue, Nuxt and TypeScript.</p>
	</section>
</template>

<style scoped>
.profile {
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	height: 100%;
	padding: clamp(1.25rem, 2vw, 2rem);
	@apply text-ink dark:text-wh;
}

.profile-meta {
	display: flex;
	align-items: center;
	gap: 0.75rem;
	font-size: 0.85rem;
	font-weight: 550;
}

.profile-avatar {
	width: 2.75rem;
	height: 2.75rem;
	border-radius: 50%;
	background: var(--tile-fill);
	border: 1px solid var(--tile-border);
}

.name-title {
	font-size: clamp(1.9rem, 10.5cqw, 3.5rem);
	font-weight: 700;
	line-height: 1.04;
	letter-spacing: -0.055em;
	text-wrap: balance;
}

.profile-role {
	margin-top: 0.45rem;
	font-size: clamp(1rem, 4.5cqw, 1.45rem);
	font-weight: 550;
}

.profile-summary {
	max-width: 38ch;
	padding-top: 0.75rem;
	border-top: 1px solid var(--tile-border);
	font-size: clamp(0.9rem, 3.8cqw, 1.05rem);
	line-height: 1.45;
	@apply text-gray-700 dark:text-gray-300;
}
</style>
