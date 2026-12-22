// Progress state and the rules that derive numbers from it. No Vue and no DOM here, so it can be unit
// tested with plain Node, and moving to the API later means replacing load/save only.
import { WEEKS, LESSONS, type Lesson, type Week } from './curriculum.ts'

export type Status = 'todo' | 'doing' | 'done'

export interface LessonProgress {
  status: Status
  notes: string
  writeup: string
}

export interface StudySession {
  id: string
  date: string // YYYY-MM-DD, local time
  lessonId: string
  minutes: number
  note: string
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>
  checkpoints: Record<string, boolean>
  sessions: StudySession[]
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

// edenalon23.github.io is one origin for all of Eden's Pages sites, so the key is namespaced:
// learning-journey keeps its own data under another key in the same localStorage.
export const STORAGE_KEY = 'investigation-suite:progress:v1'

const MAX_TEXT = 20_000
const LESSON_IDS = new Set(LESSONS.map((l) => l.id))
const WEEK_NUMBERS = new Set(WEEKS.map((w) => String(w.n)))

export const emptyState = (): ProgressState => ({ lessons: {}, checkpoints: {}, sessions: [] })
export const emptyLesson = (): LessonProgress => ({ status: 'todo', notes: '', writeup: '' })

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string => (typeof v === 'string' ? v.slice(0, MAX_TEXT) : '')

/** Only https links are ever rendered: blocks javascript: URLs, including ones from an imported backup. */
export function safeUrl(value: string): string {
  try {
    return new URL(value).protocol === 'https:' ? value : ''
  } catch {
    return ''
  }
}

const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

/** Rebuilds state field by field from untrusted JSON. Anything unknown is dropped, nothing is trusted. */
export function sanitize(raw: unknown): ProgressState {
  const state = emptyState()
  if (!isRecord(raw)) return state
  if (isRecord(raw.lessons)) {
    for (const [id, value] of Object.entries(raw.lessons)) {
      if (!LESSON_IDS.has(id) || !isRecord(value)) continue
      const status: Status = value.status === 'done' || value.status === 'doing' ? value.status : 'todo'
      state.lessons[id] = { status, notes: text(value.notes), writeup: text(value.writeup) }
    }
  }
  if (isRecord(raw.checkpoints)) {
    for (const [n, value] of Object.entries(raw.checkpoints)) {
      if (WEEK_NUMBERS.has(n) && value === true) state.checkpoints[n] = true
    }
  }
  if (Array.isArray(raw.sessions)) {
    const seen = new Set<string>()
    for (const value of raw.sessions) {
      if (!isRecord(value) || !isDate(value.date) || !LESSON_IDS.has(String(value.lessonId))) continue
      const minutes = Math.round(Number(value.minutes))
      const id = text(value.id)
      if (!id || seen.has(id) || !(minutes > 0 && minutes <= 24 * 60)) continue
      seen.add(id)
      state.sessions.push({ id, date: value.date, lessonId: String(value.lessonId), minutes, note: text(value.note) })
    }
  }
  return state
}

export function load(storage: StorageLike): ProgressState {
  try {
    return sanitize(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return emptyState()
  }
}

/** False when the browser refuses to store (private mode, quota), so the page can say so. */
export function save(storage: StorageLike, state: ProgressState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/** Throws on input that is not a backup, so a wrong paste can't silently wipe existing progress. */
export function parseBackup(json: string): ProgressState {
  const raw: unknown = JSON.parse(json)
  if (!isRecord(raw) || !isRecord(raw.lessons) || !Array.isArray(raw.sessions)) throw new Error('not a backup')
  return sanitize(raw)
}

// ---------- derived values ----------
export const statusOf = (s: ProgressState, id: string): Status => s.lessons[id]?.status ?? 'todo'

export function completion(s: ProgressState, lessons: Lesson[]): { done: number; total: number; percent: number } {
  const done = lessons.filter((l) => statusOf(s, l.id) === 'done').length
  return { done, total: lessons.length, percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0 }
}

export type WeekState = 'todo' | 'doing' | 'done'

export function weekState(s: ProgressState, week: Week): WeekState {
  const states = week.lessons.map((l) => statusOf(s, l.id))
  if (states.every((x) => x === 'done')) return 'done'
  return states.some((x) => x !== 'todo') ? 'doing' : 'todo'
}

/** What to do now: finish what is open first, otherwise the first lesson not started. */
export const nextLesson = (s: ProgressState): Lesson | undefined =>
  LESSONS.find((l) => statusOf(s, l.id) === 'doing') ?? LESSONS.find((l) => statusOf(s, l.id) === 'todo')

export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const shift = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)

/** Consecutive study days up to today. A day not logged yet today doesn't break the streak. */
export function streak(s: ProgressState, today: Date): number {
  const days = new Set(s.sessions.map((x) => x.date))
  let day = days.has(localDate(today)) ? today : shift(today, -1)
  let count = 0
  while (days.has(localDate(day))) {
    count++
    day = shift(day, -1)
  }
  return count
}

export const minutesTotal = (sessions: StudySession[]): number => sessions.reduce((sum, x) => sum + x.minutes, 0)

/** Sessions since Sunday, the first day of the week in Israel. */
export function sessionsThisWeek(s: ProgressState, today: Date): StudySession[] {
  const sunday = localDate(shift(today, -today.getDay()))
  return s.sessions.filter((x) => x.date >= sunday && x.date <= localDate(today))
}

/** The calendar week of the plan, or undefined before it starts and after it ends. */
export function calendarWeek(today: Date): Week | undefined {
  const key = localDate(today)
  return WEEKS.find((w) => {
    const [y, m, d] = w.start.split('-').map(Number)
    return key >= w.start && key < localDate(new Date(y, m - 1, d + 7))
  })
}
