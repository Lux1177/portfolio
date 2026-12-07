import {addCollection} from '@iconify/vue'
import {collections} from '@/icons-bundle'

// Регистрируем иконки локально, чтобы @iconify/vue не запрашивал их у api.iconify.design.
for (const collection of collections) {
	addCollection(collection)
}
