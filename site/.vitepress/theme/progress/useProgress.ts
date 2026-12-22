import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { emptyLesson, emptyState, load, save, STORAGE_KEY, type LessonProgress, type ProgressState } from './progressStore'

/** Reactive progress, kept in this browser. The page is prerendered, so storage is read only after mount. */
export function useProgress() {
  const state = reactive<ProgressState>(emptyState())
  const ready = ref(false)
  const saved = ref(true)
  let applying = false

  function replace(next: ProgressState, persist = true) {
    applying = true // Object.assign fires the watcher once per key: save once, at the end
    Object.assign(state, next)
    applying = false
    if (persist) saved.value = save(localStorage, state)
  }

  function lesson(id: string): LessonProgress {
    if (!state.lessons[id]) state.lessons[id] = emptyLesson()
    return state.lessons[id]
  }

  // A second open tab must not overwrite what this one just saved, so each tab follows the other's writes.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) replace(load(localStorage), false)
  }

  watch(
    state,
    () => {
      if (ready.value && !applying) saved.value = save(localStorage, state)
    },
    { deep: true, flush: 'sync' },
  )

  onMounted(() => {
    replace(load(localStorage), false)
    ready.value = true
    window.addEventListener('storage', onStorage)
  })
  onBeforeUnmount(() => window.removeEventListener('storage', onStorage))

  return { state, ready, saved, lesson, replace }
}
