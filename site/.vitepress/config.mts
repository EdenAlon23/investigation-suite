import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

// The site renders the repo's own Markdown (README, docs/, notes/, labs/), copied in by
// scripts/sync-content.mjs: one source of truth, so the website can't drift from the reviewed docs.
export default withMermaid(
  defineConfig({
    title: 'Investigation Suite',
    description: 'Digital forensics & financial-crime investigation suite: design, security baseline, roadmap and notes.',
    lang: 'en',
    base: '/investigation-suite/', // GitHub Pages project site path
    srcDir: 'content',
    cleanUrls: true,
    lastUpdated: true,
    ignoreDeadLinks: [/^https?:\/\/localhost/, /^\.\.?\/(backend|frontend|analytics|infra)/],
    head: [['meta', { name: 'referrer', content: 'no-referrer' }]],
    // Pages dominated by wide tables drop the right-hand outline so the table gets the room.
    transformPageData(pageData) {
      if (['docs/roadmap.md', 'docs/security-baseline.md'].includes(pageData.relativePath)) {
        pageData.frontmatter.aside = false
      }
    },
    themeConfig: {
      nav: [
        { text: 'My progress', link: '/progress' },
        { text: 'Architecture', link: '/docs/architecture' },
        { text: 'Roadmap', link: '/docs/roadmap' },
        { text: 'Interview notes', link: '/notes/interview-concepts' },
      ],
      sidebar: [
        {
          text: 'Design',
          items: [
            { text: 'Overview', link: '/' },
            { text: 'Architecture', link: '/docs/architecture' },
            { text: 'Domain model & ERD', link: '/docs/domain-model' },
            { text: 'Security baseline', link: '/docs/security-baseline' },
            { text: 'Dev setup', link: '/docs/dev-setup' },
          ],
        },
        {
          text: 'Plan',
          items: [
            { text: 'My progress (Hebrew)', link: '/progress' },
            { text: '12-week roadmap', link: '/docs/roadmap' },
          ],
        },
        {
          text: 'Knowledge',
          items: [
            { text: 'Interview concepts', link: '/notes/interview-concepts' },
            { text: 'Law & domain (Israel)', link: '/notes/law-and-domain' },
          ],
        },
        {
          text: 'Labs',
          items: [{ text: 'Lab write-ups', link: '/labs/' }],
        },
      ],
      socialLinks: [{ icon: 'github', link: 'https://github.com/EdenAlon23/investigation-suite' }],
      search: { provider: 'local' },
      outline: [2, 3],
      footer: { message: 'Synthetic and public data only.' },
    },
    mermaid: { securityLevel: 'strict' },
  }),
)
