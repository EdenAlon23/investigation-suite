import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/400-italic.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-sans-hebrew/hebrew-400.css'
import '@fontsource/ibm-plex-sans-hebrew/hebrew-600.css'
import '@fontsource/ibm-plex-sans-hebrew/hebrew-700.css'
import './custom.css'
import './progress/progress.css'
import CaseHero from './components/CaseHero.vue'
import ProgressTracker from './progress/ProgressTracker.vue'

export default {
  extends: DefaultTheme,
  // The hero lives in a layout slot, outside the Markdown column, so it can use the full page width.
  Layout: () => h(DefaultTheme.Layout, null, { 'home-hero-before': () => h(CaseHero) }),
  enhanceApp: ({ app }) => {
    app.component('ProgressTracker', ProgressTracker)
  },
} satisfies Theme
