// Copies the repo's Markdown (single source of truth) into site/content before every build.
// WHY copy instead of srcDir '..': Vite resolves imports relative to each page, and pages outside
// site/ can't see site/node_modules.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const repoDir = join(siteDir, '..')
const contentDir = join(siteDir, 'content')

rmSync(contentDir, { recursive: true, force: true })
mkdirSync(contentDir, { recursive: true })
// Home page: the README minus its H1 + intro paragraph (the hero component carries those).
const readme = readFileSync(join(repoDir, 'README.md'), 'utf8')
const body = readme.slice(readme.indexOf('> **Data policy:**'))
writeFileSync(
  join(contentDir, 'index.md'),
  `---\nlayout: home\nmarkdownStyles: true\ntitle: Investigation Suite\n---\n\n${body}\n`,
)
for (const dir of ['docs', 'notes', 'labs']) {
  cpSync(join(repoDir, dir), join(contentDir, dir), {
    recursive: true,
    filter: (src) => !src.endsWith('_template.md'),
  })
}
cpSync(join(contentDir, 'labs', 'README.md'), join(contentDir, 'labs', 'index.md'))
rmSync(join(contentDir, 'labs', 'README.md'))
// Pages that exist only on the site, such as the progress tracker.
cpSync(join(siteDir, 'pages'), contentDir, { recursive: true })
console.log('content synced')
