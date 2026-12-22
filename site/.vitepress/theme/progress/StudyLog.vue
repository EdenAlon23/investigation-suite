<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { LESSONS, WEEKS } from './curriculum'
import { localDate, type StudySession } from './progressStore'

const props = defineProps<{ sessions: StudySession[]; lessonId: string }>()
const emit = defineEmits<{ add: [session: Omit<StudySession, 'id'>]; remove: [id: string] }>()

const date = ref(localDate(new Date()))
const lessonId = ref(props.lessonId)
const minutes = ref(60)
const note = ref('')
watch(() => props.lessonId, (id) => (lessonId.value = id))

const titles = new Map(LESSONS.map((l) => [l.id, l.title]))
const rows = computed(() => [...props.sessions].reverse().sort((a, b) => b.date.localeCompare(a.date)))
const formatDate = (iso: string) => iso.split('-').reverse().join('.')

function submit() {
  emit('add', { date: date.value, lessonId: lessonId.value, minutes: minutes.value, note: note.value.trim() })
  note.value = ''
}
</script>

<template>
  <div>
    <form class="pt-logform" @submit.prevent="submit">
      <label class="pt-field">תאריך<input v-model="date" type="date" required /></label>
      <label class="pt-field">דקות<input v-model.number="minutes" type="number" min="5" max="1440" step="5" required /></label>
      <label class="pt-field pt-field--grow">
        שיעור
        <select v-model="lessonId" required>
          <optgroup v-for="w in WEEKS" :key="w.n" :label="`שבוע ${w.n}: ${w.title}`">
            <option v-for="l in w.lessons" :key="l.id" :value="l.id">{{ l.title }}</option>
          </optgroup>
        </select>
      </label>
      <label class="pt-field pt-field--full">מה למדתי<input v-model="note" type="text" dir="auto" maxlength="500" /></label>
      <button type="submit" class="pt-btn pt-btn--primary">הוספה ליומן</button>
    </form>

    <p v-if="!rows.length" class="pt-empty">היומן ריק. אחרי כל ישיבת לימוד רשום כאן כמה זמן למדת, והרצף והשעות יתעדכנו.</p>
    <ul v-else class="pt-log">
      <li v-for="s in rows" :key="s.id">
        <time :datetime="s.date">{{ formatDate(s.date) }}</time>
        <span class="pt-log__what"><strong>{{ titles.get(s.lessonId) }}</strong><span v-if="s.note" dir="auto">{{ s.note }}</span></span>
        <span class="pt-log__min">{{ s.minutes }} דק׳</span>
        <button type="button" class="pt-link" :aria-label="`מחיקת הרישום מ־${formatDate(s.date)}`" @click="emit('remove', s.id)">מחיקה</button>
      </li>
    </ul>
  </div>
</template>
