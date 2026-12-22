import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { LESSONS, WEEKS } from '../.vitepress/theme/progress/curriculum.ts'
import {
  calendarWeek, completion, emptyState, load, nextLesson, parseBackup, safeUrl, sanitize, save, sessionsThisWeek, streak, weekState,
  type ProgressState,
} from '../.vitepress/theme/progress/progressStore.ts'

const lesson = (status: 'todo' | 'doing' | 'done') => ({ status, notes: '', writeup: '' })
const session = (id: string, date: string, minutes = 60) => ({ id, date, lessonId: 'w1-lab', minutes, note: '' })

test('curriculum: 12 weeks, unique ids, every lesson can be studied', () => {
  assert.equal(WEEKS.length, 12)
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, 36)
  for (const l of LESSONS) {
    assert.ok(l.why && l.output && l.topics.length >= 3 && l.sources.length >= 1, l.id)
    for (const s of l.sources) assert.ok(s.focus && (s.url.startsWith('/') || safeUrl(s.url)), `${l.id}: ${s.url}`)
  }
})

test('curriculum weeks and labs still match docs/roadmap.md', () => {
  const rows = readFileSync(new URL('../../docs/roadmap.md', import.meta.url), 'utf8').split('\n')
  const labs = ['WebStrike', 'PsExec Hunt', 'Tomcat Takeover', 'Reveal', 'RedLine', 'Ramnit', 'Memory Analysis – Ransomware',
    'Szechuan Sauce', 'Szechuan Sauce', 'Endpoint Forensics', 'Bruteforce', null]
  for (const w of WEEKS) {
    const row = rows.find((r) => r.startsWith(`| ${w.n} |`)) ?? ''
    const [, m, d] = w.start.split('-').map(Number)
    const month = ['Jan', 'Feb', 'Mar'][m - 1] ?? 'Dec'
    assert.ok(row.includes(`| ${month} ${d} –`), `week ${w.n} start date`)
    const lab = labs[w.n - 1]
    if (lab) {
      assert.ok(row.includes(lab), `week ${w.n} lab in roadmap`)
      assert.ok(w.lessons.find((l) => l.kind === 'lab')?.title.includes(lab), `week ${w.n} lab in curriculum`)
    }
  }
})

test('sanitize drops unknown lessons, bad types and duplicate sessions', () => {
  const s = sanitize({
    lessons: { 'w1-lab': { status: 'hacked', notes: 5 }, nope: { status: 'done' }, 'w1-build': { status: 'done', notes: 'n', writeup: 'u' } },
    checkpoints: { 1: true, 99: true, 2: 'yes' },
    sessions: [session('a', '2027-01-01'), session('a', '2027-01-01'), session('b', 'x'), session('c', '2027-01-01', -5)],
  })
  assert.deepEqual(s.lessons, { 'w1-lab': lesson('todo'), 'w1-build': { status: 'done', notes: 'n', writeup: 'u' } })
  assert.deepEqual(s.checkpoints, { 1: true })
  assert.deepEqual(s.sessions.map((x) => x.id), ['a'])
})

test('a wrong paste is rejected instead of wiping progress', () => {
  assert.throws(() => parseBackup('hello'))
  assert.throws(() => parseBackup('{}'))
  assert.deepEqual(parseBackup(JSON.stringify(emptyState())), emptyState())
})

test('only https links are safe', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '')
  assert.equal(safeUrl('http://example.com'), '')
  assert.equal(safeUrl('https://github.com/x'), 'https://github.com/x')
})

test('load survives corrupt storage, save reports refusal', () => {
  assert.deepEqual(load({ getItem: () => '{bad', setItem: () => {} }), emptyState())
  assert.equal(save({ getItem: () => null, setItem: () => { throw new Error('quota') } }, emptyState()), false)
})

test('completion, week state and next lesson', () => {
  const s: ProgressState = emptyState()
  assert.equal(nextLesson(s)?.id, 'w1-build')
  s.lessons['w1-build'] = lesson('done')
  s.lessons['w2-lab'] = lesson('doing')
  assert.equal(nextLesson(s)?.id, 'w2-lab') // open work wins over earlier untouched work
  assert.deepEqual(completion(s, WEEKS[0].lessons), { done: 1, total: 3, percent: 33 })
  assert.equal(weekState(s, WEEKS[0]), 'doing')
  assert.equal(weekState(s, WEEKS[2]), 'todo')
})

test('streak counts back from yesterday when today is not logged, across a month boundary', () => {
  const s = { ...emptyState(), sessions: [session('a', '2027-01-31'), session('b', '2027-02-01'), session('c', '2027-01-29')] }
  assert.equal(streak(s, new Date(2027, 1, 2)), 2)
  assert.equal(streak(s, new Date(2027, 1, 3)), 0)
})

test('this week starts on Sunday', () => {
  const s = { ...emptyState(), sessions: [session('sat', '2027-01-02'), session('sun', '2027-01-03')] }
  assert.deepEqual(sessionsThisWeek(s, new Date(2027, 0, 4)).map((x) => x.id), ['sun'])
})

test('calendar week is empty outside the plan', () => {
  assert.equal(calendarWeek(new Date(2026, 11, 27)), undefined)
  assert.equal(calendarWeek(new Date(2026, 11, 28))?.n, 1)
  assert.equal(calendarWeek(new Date(2027, 2, 21))?.n, 12)
  assert.equal(calendarWeek(new Date(2027, 2, 22)), undefined)
})
