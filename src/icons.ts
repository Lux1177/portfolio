import {addCollection} from '@iconify/vue/offline'
import {collections} from '@/icons-bundle'

// Регистрируем иконки локально, чтобы @iconify/vue/offline не запрашивал их у api.iconify.design.
for (const collection of collections) {
	addCollection(collection)
}
