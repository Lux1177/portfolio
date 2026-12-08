import { readdirSync } from 'node:fs'

const imageWidths = {
  portrait: [128, 256],
  map: [288, 576],
  project: [360, 480, 600, 720, 960, 1200],
}

// CSR pages do not expose their images to Nitro's prerender crawler.
const imageRoutes = readdirSync(new URL('./public/img/', import.meta.url))
  .filter(file => file.endsWith('.webp'))
  .flatMap(file => {
    const widths = file === 'hello.webp' ? imageWidths.portrait
      : file.endsWith('-map.webp') ? imageWidths.map : imageWidths.project
    return widths.map(width => `/_ipx/w_${width}/img/${file}`)
  })

export default defineNuxtConfig({
  compatibilityDate: '2026-12-08',
  ssr: false,
  srcDir: 'src/',
  modules: ['@nuxt/image'],
  components: { dirs: [] },
  image: {
    provider: 'ipx',
    densities: [1, 2],
    presets: {
      project: { sizes: 'sm:360px md:480px xl:600px' },
    },
  },
  nitro: { prerender: { routes: imageRoutes } },
  css: ['@fontsource-variable/montserrat/wght.css', '~/assets/main.css', '~/assets/theme-transition.css'],
  postcss: { plugins: { tailwindcss: {}, autoprefixer: {} } },
  typescript: { tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } } },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: "Umarjon Alimdjanov | Web Developer Portfolio",
      meta: [
        { charset: "UTF-8" },
        { content: "width=device-width, initial-scale=1.0", name: "viewport" },
        { content: "#cdd9fc", media: "(prefers-color-scheme: light)", name: "theme-color" },
        { content: "#07080d", media: "(prefers-color-scheme: dark)", name: "theme-color" },
        { content: "Portfolio of Umarjon Alimdjanov, a web developer from Tashkent working with Vue, Nuxt and TypeScript. Projects, tech stack and CV.", name: "description" },
        { content: "Umarjon Alimdjanov", name: "author" },
        { content: "Portfolio, Web Developer, VueJS, NuxtJS, JavaScript, TypeScript", name: "keywords" },
        { content: "website", property: "og:type" },
        { content: "Umarjon Alimdjanov", property: "og:site_name" },
        { content: "Umarjon Alimdjanov | Web Developer Portfolio", property: "og:title" },
        { content: "Web developer from Tashkent: Vue, Nuxt, TypeScript. Projects, tech stack and CV.", property: "og:description" },
        { content: "https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/", property: "og:url" },
        { content: "https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/og-image.png", property: "og:image" },
        { content: "1200", property: "og:image:width" },
        { content: "630", property: "og:image:height" },
        { content: "Umarjon Alimdjanov, web developer", property: "og:image:alt" },
        { content: "summary_large_image", name: "twitter:card" },
        { content: "Umarjon Alimdjanov | Web Developer Portfolio", name: "twitter:title" },
        { content: "Web developer from Tashkent: Vue, Nuxt, TypeScript. Projects, tech stack and CV.", name: "twitter:description" },
        { content: "https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/og-image.png", name: "twitter:image" },
      ],
      link: [
        { href: "/logo.png", rel: "icon" },
        { href: "https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/", rel: "canonical" },
      ],
      script: [
        { innerHTML: `(function () {
	try {
		var t = localStorage.getItem('theme');
		if (t !== 'light' && t !== 'dark') {
			t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
		}
		document.documentElement.className = t;
		var c = t === 'dark' ? '#07080d' : '#e9e8ef';
		document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', c); });
	} catch (e) {
	}
})();`, tagPriority: "low" },
        { type: 'application/ld+json', innerHTML: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          "name": "Umarjon Alimdjanov",
          "jobTitle": "Web Developer",
          "url": "https://portfolio-ualimdjanov10-gmailcoms-projects.vercel.app/",
          "sameAs": [
            "https://github.com/Lux1177",
            "https://www.linkedin.com/in/lux1177",
            "https://www.instagram.com/lux1177/"
          ]
        }) },
      ],
      style: [{ innerHTML: ".boot { color: #1d1d1d; }\n\t\thtml.dark .boot { color: #e7e9ee; }\n\t\t.boot a { color: inherit; }" }],
    },
  },
})
