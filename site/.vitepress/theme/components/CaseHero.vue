<script setup lang="ts">
import { withBase } from 'vitepress'

// Synthetic peel chain (no real addresses). Each hop keeps most of the balance and peels a little off.
const hops = [
  { x: 60, y: 70, label: 'bc1q…7f3a', amount: '12.40 BTC' },
  { x: 190, y: 120, label: 'bc1q…c91e', amount: '11.62' },
  { x: 320, y: 170, label: 'bc1q…04bd', amount: '10.95' },
  { x: 450, y: 220, label: 'bc1q…e8a2', amount: '10.24' },
]
const peels = [
  { from: 0, x: 150, y: 250, amount: '0.78' },
  { from: 1, x: 280, y: 290, amount: '0.67' },
  { from: 2, x: 410, y: 330, amount: '0.71' },
]
const exchange = { x: 548, y: 300 }
</script>

<template>
  <section class="case-hero" aria-labelledby="case-hero-title">
    <div class="case-hero__text">
      <h1 id="case-hero-title" class="case-hero__title">Investigation Suite</h1>
      <p class="case-hero__lede">
        Follow the money from wallet to exchange, from bank statement to suspect, and keep every
        exhibit admissible on the way. A modular forensics and financial-crime system, built in
        12 weeks.
      </p>
      <div class="case-hero__actions">
        <a class="case-hero__btn case-hero__btn--primary" :href="withBase('/docs/architecture')">Read the architecture</a>
        <a class="case-hero__btn" :href="withBase('/docs/roadmap')">See the 12-week plan</a>
        <a class="case-hero__btn" :href="withBase('/progress')">Track my progress</a>
      </div>
    </div>

    <figure class="case-hero__figure">
      <svg viewBox="-60 30 670 345" role="img" aria-labelledby="peel-title peel-desc">
        <title id="peel-title">A traced peel chain</title>
        <desc id="peel-desc">
          A source wallet holding 12.40 BTC passes the balance through four addresses. Each hop peels a
          small amount to a new address, and the remainder reaches an exchange deposit address.
        </desc>

        <!-- peel edges -->
        <g class="peel">
          <line
            v-for="p in peels"
            :key="'pl' + p.from"
            :x1="hops[p.from].x"
            :y1="hops[p.from].y"
            :x2="p.x"
            :y2="p.y"
          />
          <g v-for="p in peels" :key="'pn' + p.from">
            <circle :cx="p.x" :cy="p.y" r="6" />
            <text :x="p.x + 12" :y="p.y + 4" class="amt">{{ p.amount }}</text>
          </g>
        </g>

        <!-- traced path: one stroke, drawn once on load -->
        <polyline
          class="trace"
          :points="[...hops.map(h => `${h.x},${h.y}`), `${exchange.x},${exchange.y}`].join(' ')"
          pathLength="1"
        />

        <g class="hop" v-for="(h, i) in hops" :key="h.label">
          <circle :cx="h.x" :cy="h.y" :r="i === 0 ? 11 : 8" :class="{ source: i === 0 }" />
          <text :x="h.x" :y="h.y - 18" text-anchor="middle" class="addr">{{ h.label }}</text>
          <text v-if="i === 0" :x="h.x - 20" :y="h.y + 5" text-anchor="end" class="amt">{{ h.amount }}</text>
        </g>

        <g class="exchange">
          <rect :x="exchange.x - 14" :y="exchange.y - 14" width="28" height="28" rx="3" />
          <text :x="exchange.x" :y="exchange.y + 34" text-anchor="middle" class="addr">Exchange</text>
          <text :x="exchange.x" :y="exchange.y + 50" text-anchor="middle" class="amt">KYC request</text>
        </g>
      </svg>
      <figcaption>
        A peel chain, traced. The large remainder moves hop by hop while small amounts peel off to
        cash-out addresses. The trail ends at an exchange, where a KYC request turns an address into a
        name. Synthetic data.
      </figcaption>
    </figure>
  </section>
</template>
