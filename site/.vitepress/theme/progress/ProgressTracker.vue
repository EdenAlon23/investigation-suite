<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import BackupPanel from './BackupPanel.vue'
import { KIND_LABEL, LESSONS, STAGES, WEEKS, type Lesson, type LessonKind, type Week } from './curriculum'
import LessonItem from './LessonItem.vue'
import {
  calendarWeek, completion, minutesTotal, nextLesson, sessionsThisWeek, statusOf, streak, weekState,
  type Status, type StudySession,
} from './progressStore'
import StudyLog from './StudyLog.vue'
import { useProgress } from './useProgress'

const { state, ready, saved, lesson: editLesson, replace } = useProgress()

const view = ref<'path' | 'log'>('path')
const openLessons = ref(new Set<string>())
const query = ref('')
const kind = ref<LessonKind | ''>('')
const status = ref<Status | ''>('')
const logLessonId = ref(LESSONS[0].id)
const today = ref<Date>() // set after mount: the build date must not be baked into the page

const total = computed(() => completion(state, LESSONS))
const next = computed(() => nextLesson(state))
const nextWeek = computed(() => WEEKS.find((w) => w.lessons.some((l) => l.id === next.value?.id)))
const current = computed(() => (today.value ? calendarWeek(today.value) : undefined))
const checkpointsDone = computed(() => WEEKS.filter((w) => state.checkpoints[w.n]).length)
const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10
const stats = computed(() => [
  { value: hours(minutesTotal(state.sessions)), label: 'שעות לימוד' },
  { value: today.value ? hours(minutesTotal(sessionsThisWeek(state, today.value))) : 0, label: 'שעות השבוע' },
  { value: today.value ? streak(state, today.value) : 0, label: 'ימים ברצף' },
  { value: `${checkpointsDone.value}/12`, label: 'בדיקות עצמיות' },
])
const minutesByLesson = computed(() => {
  const map = new Map<string, number>()
  for (const s of state.sessions) map.set(s.lessonId, (map.get(s.lessonId) ?? 0) + s.minutes)
  return map
})

// Search covers explanations and sources too, so "UTXO" or "Autopsy" finds the lesson that teaches it.
const searchText = new Map(
  WEEKS.flatMap((w) =>
    w.lessons.map((l) => [l.id, [w.title, l.title, l.why, l.output, ...l.topics, ...l.sources.flatMap((s) => [s.title, s.focus])].join(' ').toLowerCase()]),
  ),
)
const filtering = computed(() => Boolean(query.value.trim() || kind.value || status.value))
const matches = (l: Lesson) =>
  (!kind.value || l.kind === kind.value) &&
  (!status.value || statusOf(state, l.id) === status.value) &&
  (searchText.get(l.id) ?? '').includes(query.value.trim().toLowerCase())
const visibleStages = computed(() =>
  STAGES.map((stage) => ({
    stage,
    weeks: stage.weeks.map((week) => ({ week, lessons: week.lessons.filter(matches) })).filter((w) => w.lessons.length),
  })).filter((s) => s.weeks.length),
)

const formatRange = (w: Week) => {
  const [y, m, d] = w.start.split('-').map(Number)
  const end = new Date(y, m - 1, d + 6)
  return `${d}.${m} עד ${end.getDate()}.${end.getMonth() + 1}`
}
const WEEK_STATE_LABEL = { todo: 'לא התחיל', doing: 'בתהליך', done: 'הושלם' }

function toggle(id: string) {
  if (!openLessons.value.delete(id)) openLessons.value.add(id)
}
function clearFilters() {
  query.value = ''
  kind.value = ''
  status.value = ''
}
async function goTo(id: string) {
  view.value = 'path'
  clearFilters()
  if (LESSONS.some((l) => l.id === id)) openLessons.value.add(id)
  await nextTick()
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
// Deep links: /progress#w4-lab opens that lesson, #week-4 scrolls to that week.
const followHash = () => {
  const id = decodeURIComponent(location.hash.slice(1))
  if (LESSONS.some((l) => l.id === id) || /^week-\d+$/.test(id)) void goTo(id)
}

function openLog(lessonId: string) {
  logLessonId.value = lessonId
  view.value = 'log'
  void nextTick(() => document.getElementById('pt-views')?.scrollIntoView({ block: 'start' }))
}
function showLog() {
  logLessonId.value = next.value?.id ?? LESSONS[0].id
  view.value = 'log'
}
function addSession(session: Omit<StudySession, 'id'>) {
  state.sessions.push({ id: crypto.randomUUID(), ...session })
  if (statusOf(state, session.lessonId) === 'todo') editLesson(session.lessonId).status = 'doing'
}
function removeSession(id: string) {
  state.sessions = state.sessions.filter((s) => s.id !== id)
}

onMounted(() => {
  today.value = new Date()
  followHash()
  window.addEventListener('hashchange', followHash)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', followHash))
</script>

<template>
  <div class="pt" dir="rtl" lang="he">
    <header class="pt-head">
      <div class="pt-head__top">
        <div>
          <h1>ההתקדמות שלי</h1>
          <p class="pt-head__count"><strong>{{ total.done }}</strong> מתוך {{ total.total }} שיעורים הושלמו</p>
        </div>
        <dl class="pt-stats">
          <div v-for="s in stats" :key="s.label"><dt>{{ s.label }}</dt><dd><bdi>{{ s.value }}</bdi></dd></div>
        </dl>
      </div>

      <nav class="pt-trail" aria-label="12 השבועות">
        <ol>
          <li v-for="w in WEEKS" :key="w.n" :data-state="weekState(state, w)" :data-now="current?.n === w.n || undefined">
            <a :href="`#week-${w.n}`" :aria-label="`שבוע ${w.n}: ${w.title}. ${WEEK_STATE_LABEL[weekState(state, w)]}`" :title="w.title" @click.prevent="goTo(`week-${w.n}`)">
              {{ w.n }}
            </a>
          </li>
        </ol>
      </nav>

      <div v-if="next && nextWeek" class="pt-next">
        <p>
          <span>השיעור הבא, שבוע {{ nextWeek.n }}</span>
          <strong>{{ next.title }}</strong>
        </p>
        <button type="button" class="pt-btn pt-btn--primary" @click="goTo(next.id)">פתיחת השיעור</button>
      </div>
      <p v-else class="pt-next pt-next--done"><strong>סיימת את כל 36 השיעורים.</strong></p>
    </header>

    <div id="pt-views" class="pt-views">
      <button type="button" :aria-pressed="view === 'path'" @click="view = 'path'">מסלול השיעורים</button>
      <button type="button" :aria-pressed="view === 'log'" @click="showLog">יומן לימוד</button>
      <span class="pt-saved" :class="{ 'pt-error': !saved }" role="status">
        {{ !ready ? '' : saved ? 'נשמר בדפדפן הזה' : 'הדפדפן חוסם שמירה. ההתקדמות תימחק כשהעמוד ייסגר.' }}
      </span>
    </div>

    <template v-if="view === 'path'">
      <div class="pt-filters" role="search">
        <input v-model="query" type="search" dir="auto" placeholder="חיפוש נושא, כלי או מקור" aria-label="חיפוש בשיעורים" />
        <select v-model="kind" aria-label="סוג שיעור">
          <option value="">כל הסוגים</option>
          <option v-for="(label, k) in KIND_LABEL" :key="k" :value="k">{{ label }}</option>
        </select>
        <select v-model="status" aria-label="סטטוס">
          <option value="">כל הסטטוסים</option>
          <option value="todo">לא התחלתי</option>
          <option value="doing">בתהליך</option>
          <option value="done">סיימתי</option>
        </select>
      </div>

      <div v-if="!visibleStages.length" class="pt-empty">
        <p>אין שיעור שמתאים לחיפוש.</p>
        <button type="button" class="pt-btn" @click="clearFilters">ניקוי החיפוש</button>
      </div>

      <section v-for="{ stage, weeks } in visibleStages" :key="stage.n" class="pt-stage" :aria-labelledby="`stage-${stage.n}`">
        <div class="pt-stage__intro">
          <h2 :id="`stage-${stage.n}`">שלב {{ stage.n }}: {{ stage.title }}</h2>
          <template v-if="!filtering">
            <p>{{ stage.summary }}</p>
            <p class="pt-stage__gate"><strong>סימן שסיימת את השלב:</strong> {{ stage.gate }}</p>
          </template>
        </div>

        <section v-for="{ week, lessons } in weeks" :id="`week-${week.n}`" :key="week.n" class="pt-week" :data-state="weekState(state, week)">
          <div class="pt-week__side">
            <h3>שבוע {{ week.n }}</h3>
            <p><bdi>{{ formatRange(week) }}</bdi></p>
            <p v-if="current?.n === week.n" class="pt-week__now">השבוע הנוכחי</p>
          </div>
          <div class="pt-week__main">
            <h4>{{ week.title }}</h4>
            <p v-if="!filtering" class="pt-week__summary">{{ week.summary }}</p>
            <ul class="pt-lessons">
              <LessonItem
                v-for="l in lessons"
                :key="l.id"
                :lesson="l"
                :progress="state.lessons[l.id]"
                :minutes="minutesByLesson.get(l.id) ?? 0"
                :open="openLessons.has(l.id)"
                @toggle="toggle(l.id)"
                @change="Object.assign(editLesson(l.id), $event)"
                @log="openLog(l.id)"
              />
            </ul>
            <label v-if="!filtering" class="pt-checkpoint">
              <input type="checkbox" :checked="state.checkpoints[week.n] ?? false" @change="state.checkpoints[week.n] = ($event.target as HTMLInputElement).checked" />
              <span><strong>בדיקה עצמית, בלי דפים:</strong> {{ week.checkpoint }}</span>
            </label>
          </div>
        </section>
      </section>
    </template>

    <StudyLog v-else :sessions="state.sessions" :lesson-id="logLessonId" @add="addSession" @remove="removeSession" />

    <BackupPanel :state="state" @restore="replace" />
  </div>
</template>
