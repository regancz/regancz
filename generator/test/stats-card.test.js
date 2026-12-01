import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderStatsCard } from '../src/stats-card.js'

const stats = { login: 'regancz', totalStars: 1234, totalCommits: 42, totalPRs: 7, totalIssues: 3 }

test('renderStatsCard emits a well-formed svg with dracula background', () => {
  const svg = renderStatsCard(stats).trim()
  assert.ok(svg.startsWith('<svg'))
  assert.ok(svg.endsWith('</svg>'))
  assert.ok(svg.includes('rx="10"'))
  assert.ok(svg.includes('#282a36'))
})

test('renderStatsCard uses 450x230 geometry to match langs card height', () => {
  const svg = renderStatsCard(stats)
  assert.ok(svg.includes('width="450"'))
  assert.ok(svg.includes('height="230"'))
  assert.ok(svg.includes('viewBox="0 0 450 230"'))
})

test('renderStatsCard shows title and formatted stat values', () => {
  const svg = renderStatsCard(stats)
  assert.ok(svg.includes(`regancz's GitHub Stats`))
  assert.ok(svg.includes('1.2k'))
  assert.ok(svg.includes('42'))
  assert.ok(svg.includes('7'))
  assert.ok(svg.includes('3'))
})

test('renderStatsCard escapes login in title', () => {
  const svg = renderStatsCard({ ...stats, login: 'a<b&c' })
  assert.ok(svg.includes('a&lt;b&amp;c'))
  assert.ok(!svg.includes('a<b&c'))
})
