import PersonalInfo from "@/components/grid-items/personal-info.vue";
import SlidingText from "@/components/grid-items/sliding-text.vue";
import Map from "@/components/grid-items/map.vue";
import Resume from "@/components/grid-items/resume.vue";
import Theme from "@/components/grid-items/theme.vue";
import TechStack from "@/components/grid-items/tech-stack.vue";
import Instagram from "@/components/grid-items/socials/instagram.vue";
import Github from "@/components/grid-items/socials/github.vue";
import Linkedin from "@/components/grid-items/socials/linkedin.vue";
import Email from "@/components/grid-items/socials/email.vue";
import Education from "@/components/grid-items/education.vue";
import CrmSystem from "@/components/grid-items/projects/crm-system.vue";
import VueSneakers from "@/components/grid-items/projects/vue-sneakers.vue";
import EBook from "@/components/grid-items/projects/e-book.vue";
import AvaProject from "@/components/grid-items/projects/ava-project.vue";
import IpdcFinance from "@/components/grid-items/projects/ipdc-finance.vue";
import ApiStarter from "@/components/grid-items/projects/api-starter.vue";
import type {PortfolioBreakpoint, PortfolioTab} from './config'
import type {TileDef} from "@/lib/drag-grid";

/**
 * Раскладка карточек: layouts[брейкпоинт][вкладка] = [x, y, w, h] в ячейках сетки (12 колонок).
 * Порядок в массиве = порядок в DOM.
 */
export const tiles: TileDef<PortfolioBreakpoint, PortfolioTab>[] = [
	{
		id: 'personal-info',
		component: PersonalInfo,
		layouts: {
			desktop: {all: [0, 0, 5, 8], about: [0, 0, 5, 8], work: [6, 39, 6, 8]},
			md: {all: [0, 0, 6, 12], about: [0, 0, 6, 12], work: [6, 55, 6, 12]},
			mobile: {all: [0, 1, 12, 8], about: [0, 0, 12, 8], work: [0, 73, 12, 8]},
		},
	},
	{
		id: 'sliding-text',
		component: SlidingText,
		layouts: {
			desktop: {all: [5, 0, 7, 2], about: [7, 8, 5, 2], work: [0, 55, 12, 2]},
			md: {all: [6, 0, 6, 2], about: [7, 22, 5, 2], work: [6, 67, 6, 2]},
			mobile: {all: [0, 0, 12, 1], about: [0, 29, 12, 1], work: [0, 72, 12, 1]},
		},
	},
	{
		id: 'map',
		component: Map,
		layouts: {
			desktop: {all: [5, 2, 3, 6], about: [9, 0, 3, 8], work: [9, 47, 3, 8]},
			md: {all: [9, 12, 3, 14], about: [8, 0, 4, 8], work: [9, 69, 3, 12]},
			mobile: {all: [0, 15, 12, 5], about: [0, 8, 12, 5], work: [0, 96, 12, 8]},
		},
	},
	{
		id: 'resume',
		component: Resume,
		layouts: {
			desktop: {all: [8, 2, 4, 3], about: [7, 10, 5, 3], work: [6, 0, 6, 3]},
			md: {all: [6, 2, 6, 5], about: [7, 12, 5, 5], work: [6, 0, 6, 5]},
			mobile: {all: [0, 9, 12, 3], about: [0, 30, 12, 3], work: [0, 0, 12, 3]},
		},
	},
	{
		id: 'theme',
		component: Theme,
		layouts: {
			desktop: {all: [8, 5, 4, 3], about: [7, 13, 5, 3], work: [6, 3, 6, 3]},
			md: {all: [6, 7, 6, 5], about: [7, 17, 5, 5], work: [6, 5, 6, 5]},
			mobile: {all: [0, 12, 12, 3], about: [0, 33, 12, 3], work: [0, 3, 12, 3]},
		},
	},
	{
		id: 'tech-stack',
		component: TechStack,
		layouts: {
			desktop: {all: [2, 8, 4, 8], about: [0, 8, 7, 8], work: [4, 47, 5, 8]},
			md: {all: [0, 12, 5, 14], about: [0, 12, 7, 12], work: [4, 69, 5, 12]},
			mobile: {all: [0, 28, 12, 7], about: [0, 21, 12, 8], work: [0, 81, 12, 7]},
		},
	},
	{
		id: 'instagram',
		component: Instagram,
		layouts: {
			desktop: {all: [0, 8, 2, 4], about: [5, 0, 2, 4], work: [0, 47, 2, 4]},
			md: {all: [5, 12, 2, 7], about: [6, 0, 2, 4], work: [0, 69, 2, 6]},
			mobile: {all: [0, 20, 6, 4], about: [0, 13, 6, 4], work: [0, 88, 6, 4]},
		},
	},
	{
		id: 'github',
		component: Github,
		layouts: {
			desktop: {all: [0, 12, 2, 4], about: [7, 0, 2, 4], work: [2, 47, 2, 4]},
			md: {all: [7, 12, 2, 7], about: [6, 4, 2, 4], work: [2, 69, 2, 6]},
			mobile: {all: [6, 20, 6, 4], about: [6, 13, 6, 4], work: [6, 88, 6, 4]},
		},
	},
	{
		id: 'linkedin',
		component: Linkedin,
		layouts: {
			desktop: {all: [0, 16, 2, 4], about: [5, 4, 2, 4], work: [0, 51, 2, 4]},
			md: {all: [5, 19, 2, 7], about: [6, 8, 2, 4], work: [0, 75, 2, 6]},
			mobile: {all: [0, 24, 6, 4], about: [0, 17, 6, 4], work: [0, 92, 6, 4]},
		},
	},
	{
		id: 'email',
		component: Email,
		layouts: {
			desktop: {all: [2, 16, 4, 4], about: [7, 4, 2, 4], work: [2, 51, 2, 4]},
			md: {all: [7, 19, 2, 7], about: [8, 8, 4, 4], work: [2, 75, 2, 6]},
			mobile: {all: [6, 24, 6, 4], about: [6, 17, 6, 4], work: [6, 92, 6, 4]},
		},
	},
	{
		id: 'education',
		component: Education,
		layouts: {
			desktop: {all: [6, 8, 6, 14], about: [6, 16, 6, 14], work: [0, 33, 6, 14]},
			md: {all: [1, 26, 10, 19], about: [1, 24, 10, 19], work: [0, 45, 6, 24]},
			mobile: {all: [0, 35, 12, 17], about: [0, 36, 12, 17], work: [0, 55, 12, 17]},
		},
	},
	{
		id: 'crm-system',
		component: CrmSystem,
		layouts: {
			desktop: {all: [0, 20, 6, 11], about: [0, 16, 6, 11], work: [0, 0, 6, 11]},
			md: {all: [0, 45, 6, 15], about: [0, 43, 6, 15], work: [0, 0, 6, 15]},
			mobile: {all: [0, 52, 12, 8], about: [0, 53, 12, 8], work: [0, 6, 12, 8]},
		},
	},
	{
		id: 'vue-sneakers',
		component: VueSneakers,
		layouts: {
			desktop: {all: [6, 22, 6, 11], about: [0, 27, 6, 11], work: [6, 6, 6, 11]},
			md: {all: [6, 45, 6, 15], about: [6, 43, 6, 15], work: [6, 10, 6, 15]},
			mobile: {all: [0, 60, 12, 8], about: [0, 61, 12, 8], work: [0, 14, 12, 8]},
		},
	},
	{
		id: 'ebook',
		component: EBook,
		layouts: {
			desktop: {all: [0, 31, 6, 11], about: [6, 30, 6, 11], work: [0, 11, 6, 11]},
			md: {all: [0, 60, 6, 15], about: [0, 58, 6, 15], work: [0, 15, 6, 15]},
			mobile: {all: [0, 68, 12, 9], about: [0, 69, 12, 9], work: [0, 22, 12, 9]},
		},
	},
	{
		id: 'ava-project',
		component: AvaProject,
		layouts: {
			desktop: {all: [6, 33, 6, 11], about: [0, 38, 6, 11], work: [6, 17, 6, 11]},
			md: {all: [6, 60, 6, 15], about: [6, 58, 6, 15], work: [6, 25, 6, 15]},
			mobile: {all: [0, 77, 12, 8], about: [0, 78, 12, 8], work: [0, 31, 12, 8]},
		},
	},
	{
		id: 'ipdc-finance',
		component: IpdcFinance,
		layouts: {
			desktop: {all: [0, 42, 6, 11], about: [6, 41, 6, 11], work: [0, 22, 6, 11]},
			md: {all: [0, 75, 6, 15], about: [0, 73, 6, 15], work: [0, 30, 6, 15]},
			mobile: {all: [0, 85, 12, 8], about: [0, 86, 12, 8], work: [0, 39, 12, 8]},
		},
	},
	{
		id: 'api-starter',
		component: ApiStarter,
		layouts: {
			desktop: {all: [6, 44, 6, 11], about: [0, 49, 6, 11], work: [6, 28, 6, 11]},
			md: {all: [6, 75, 6, 15], about: [6, 73, 6, 15], work: [6, 40, 6, 15]},
			mobile: {all: [0, 93, 12, 8], about: [0, 94, 12, 8], work: [0, 47, 12, 8]},
		},
	},
]
