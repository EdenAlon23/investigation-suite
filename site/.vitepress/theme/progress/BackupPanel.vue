<script setup lang="ts">
import { ref } from 'vue'
import { localDate, parseBackup, type ProgressState } from './progressStore'

const props = defineProps<{ state: ProgressState }>()
const emit = defineEmits<{ restore: [state: ProgressState] }>()
const message = ref('')

function download() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(props.state, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `investigation-progress-${localDate(new Date())}.json`
  a.click()
  URL.revokeObjectURL(url)
  message.value = 'קובץ הגיבוי ירד.'
}

async function restore(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // choosing the same file again must fire change
  if (!file) return
  try {
    emit('restore', parseBackup(await file.text()))
    message.value = 'ההתקדמות שוחזרה מהגיבוי.'
  } catch {
    message.value = 'זה לא קובץ גיבוי של העמוד הזה. ההתקדמות לא השתנתה.'
  }
}
</script>

<template>
  <section class="pt-backup" aria-labelledby="pt-backup-title">
    <h2 id="pt-backup-title">גיבוי</h2>
    <p>
      ההתקדמות והסיכומים נשמרים רק בדפדפן הזה, ולא עולים לשום מקום. כדי לעבור למחשב אחר, הורד גיבוי ושחזר אותו שם. השחזור
      מחליף את מה שיש כאן. אל תכתוב כאן פרטים של תיקים אמיתיים.
    </p>
    <div class="pt-backup__actions">
      <button type="button" class="pt-btn" @click="download">הורדת גיבוי</button>
      <label class="pt-btn pt-btn--file">שחזור מגיבוי<input type="file" accept="application/json,.json" @change="restore" /></label>
    </div>
    <p role="status" class="pt-backup__msg">{{ message }}</p>
  </section>
</template>
