import {defineStore} from 'pinia'

interface INavbarTab {
	tab: string
}

export const useNavbarStateStore = defineStore('nav-state', {
	state: (): INavbarTab => ({tab: 'all'}),
	actions: {
		set(tab: string) {
			this.tab = tab
		}
	}
})

