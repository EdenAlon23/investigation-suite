// Copies the repo's Markdown (single source of truth) into site/content before every build.
// WHY copy instead of srcDir '..': Vite resolves imports relative to each page, and pages outside
// site/ can't see site/node_modules.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const repoDir = join(siteDir, '..')
const contentDir = join(siteDir, 'content')

rmSync(contentDir, { recursive: true, force: true })
mkdirSync(contentDir, { recursive: true })
cpSync(join(repoDir, 'README.md'), join(contentDir, 'index.md'))
for (const dir of ['docs', 'notes', 'labs']) {
  cpSync(join(repoDir, dir), join(contentDir, dir), {
    recursive: true,
    filter: (src) => !src.endsWith('_template.md'),
  })
}
cpSync(join(contentDir, 'labs', 'README.md'), join(contentDir, 'labs', 'index.md'))
rmSync(join(contentDir, 'labs', 'README.md'))
console.log('content synced')
