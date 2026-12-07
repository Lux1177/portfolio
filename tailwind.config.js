/** @type {import('tailwindcss').Config} */

export default {
	plugins: [],
	darkMode: 'selector',
	content: [
		'./index.html',
		'./src/**/*.{vue,js,ts,jsx,tsx}',
	],
	theme: {
		extend: {
			colors: {
				borderDark: '#31363e',
				wh: '#e7e9ee',
				// «Чернила» текста: глубокий индиго в светлой теме (значение задаёт токен --ink-rgb в main.css)
				ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
			},
			aspectRatio: {
				'5/3': '5 / 3',
			},
		},
	},

}

