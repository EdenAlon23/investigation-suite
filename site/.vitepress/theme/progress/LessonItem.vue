<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { KIND_LABEL, type Lesson } from './curriculum'
import { safeUrl, type LessonProgress, type Status } from './progressStore'

const props = defineProps<{ lesson: Lesson; progress?: LessonProgress; minutes: number; open: boolean }>()
const emit = defineEmits<{ toggle: []; change: [patch: Partial<LessonProgress>]; log: [] }>()

const STATUSES: { value: Status; label: string }[] = [
  { value: 'todo', label: 'לא התחלתי' },
  { value: 'doing', label: 'בתהליך' },
  { value: 'done', label: 'סיימתי' },
]

const status = computed<Status>(() => props.progress?.status ?? 'todo')
const writeup = computed(() => props.progress?.writeup ?? '')
const writeupUrl = computed(() => safeUrl(writeup.value))
const isInternal = (url: string) => url.startsWith('/')
// dir=auto would read "FATF: …" with a Hebrew remainder as left-to-right and put the colon on the wrong side.
const titleDir = (title: string) => (/[\u0590-\u05FF]/.test(title) ? 'rtl' : 'ltr')
const value = (e: Event) => (e.target as HTMLInputElement | HTMLTextAreaElement).value
</script>

<template>
  <li :id="lesson.id" class="pt-lesson" :data-status="status">
    <div class="pt-lesson__row">
      <button
        type="button"
        class="pt-check"
        :aria-pressed="status === 'done'"
        :aria-label="`סיימתי: ${lesson.title}`"
        @click="emit('change', { status: status === 'done' ? 'todo' : 'done' })"
      >
        <svg v-if="status === 'done'" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
      </button>
      <button type="button" class="pt-lesson__open" :aria-expanded="open" :aria-controls="`${lesson.id}-body`" @click="emit('toggle')">
        <span class="pt-lesson__kind">{{ KIND_LABEL[lesson.kind] }}</span>
        <span class="pt-lesson__title">{{ lesson.title }}</span>
        <span v-if="status === 'doing'" class="pt-lesson__doing">בתהליך</span>
        <svg class="pt-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" /></svg>
      </button>
    </div>

    <div v-if="open" :id="`${lesson.id}-body`" class="pt-lesson__body">
      <p class="pt-lesson__why">{{ lesson.why }}</p>

      <div class="pt-lesson__cols">
        <section>
          <h5>מה ללמוד</h5>
          <ul class="pt-topics">
            <li v-for="t in lesson.topics" :key="t">{{ t }}</li>
          </ul>
        </section>
        <section>
          <h5>מאיפה ללמוד, לפי הסדר</h5>
          <ol class="pt-sources">
            <li v-for="s in lesson.sources" :key="s.url + s.focus">
              <a v-if="isInternal(s.url)" :href="withBase(s.url)"><span :dir="titleDir(s.title)">{{ s.title }}</span></a>
              <a v-else :href="s.url" target="_blank" rel="noopener noreferrer"><span :dir="titleDir(s.title)">{{ s.title }}</span></a>
              <span class="pt-sources__focus">{{ s.focus }}</span>
            </li>
          </ol>
        </section>
      </div>

      <p class="pt-lesson__output"><strong>בסוף השיעור:</strong> {{ lesson.output }}</p>

      <div class="pt-mine">
        <fieldset class="pt-status">
          <legend>איפה אני עומד</legend>
          <label v-for="s in STATUSES" :key="s.value">
            <input type="radio" :name="`${lesson.id}-status`" :checked="status === s.value" @change="emit('change', { status: s.value })" />
            <span>{{ s.label }}</span>
          </label>
        </fieldset>
        <div class="pt-time">
          <span>{{ minutes ? `נרשמו ${minutes} דקות` : 'עוד לא נרשם זמן' }}</span>
          <button type="button" class="pt-btn" @click="emit('log')">רישום זמן לימוד</button>
        </div>
        <label class="pt-field pt-field--wide">
          הסיכום שלי
          <textarea rows="4" dir="auto" :value="progress?.notes ?? ''" @input="emit('change', { notes: value($event) })" />
        </label>
        <label class="pt-field pt-field--wide">
          קישור ל־write-up או ל־PR
          <input type="url" dir="ltr" placeholder="https://github.com/…" :value="writeup" @change="emit('change', { writeup: value($event).trim() })" />
        </label>
        <p v-if="writeup" class="pt-writeup">
          <a v-if="writeupUrl" :href="writeupUrl" target="_blank" rel="noopener noreferrer">פתיחת ה־write-up</a>
          <span v-else class="pt-error">הקישור צריך להתחיל ב־<bdi>https://</bdi></span>
        </p>
      </div>
    </div>
  </li>
</template>
