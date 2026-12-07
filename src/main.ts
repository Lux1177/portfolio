import './assets/main.css'
import './assets/theme-transition.css'
import './icons'

import {createApp} from 'vue'
import {createPinia} from 'pinia'
import App from './App.vue'

const app = createApp(App)

app.use(createPinia())

app.mount('#app')
