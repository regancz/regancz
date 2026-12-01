import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderLangsCard } from '../src/langs-card.js'

const langs8 = Array.from({ length: 8 }, (_, i) => ({
  name: `Lang${i}`, color: `#00000${i}`, bytes: 100 - i,
}))

test('renderLangsCard shows first 6 languages by default', () => {
  const svg = renderLangsCard(langs8)
  for (let i = 0; i < 6; i++) assert.ok(svg.includes(`Lang${i}`), `missing Lang${i}`)
  assert.ok(!svg.includes('Lang6'))
  assert.ok(!svg.includes('Lang7'))
})

test('renderLangsCard honors custom limit', () => {
  const svg = renderLangsCard(langs8, { limit: 2 })
  assert.ok(svg.includes('Lang0'))
  assert.ok(svg.includes('Lang1'))
  assert.ok(!svg.includes('Lang2'))
})

test('renderLangsCard renders percentage and falls back to muted color', () => {
  const svg = renderLangsCard([
    { name: 'Go', color: '#00ADD8', bytes: 50 },
    { name: 'Shell', color: null, bytes: 50 },
  ])
  assert.ok(svg.includes('50%'))
  assert.ok(svg.includes('#00ADD8'))
  assert.ok(svg.includes('#6272a4'))
})

test('renderLangsCard empty langs renders placeholder without NaN', () => {
  const svg = renderLangsCard([])
  assert.ok(svg.includes('No language data'))
  assert.ok(svg.includes('#6272a4'))
  assert.ok(!svg.includes('NaN'))
})

test('renderLangsCard emits title and well-formed svg', () => {
  const svg = renderLangsCard(langs8).trim()
  assert.ok(svg.startsWith('<svg'))
  assert.ok(svg.endsWith('</svg>'))
  assert.ok(svg.includes('Top Languages'))
})

test('renderLangsCard keeps fixed 230 height for any row count', () => {
  for (const n of [0, 1, 3, 6]) {
    const svg = renderLangsCard(langs8.slice(0, n))
    assert.ok(svg.includes('height="230"'), `height attr for ${n} rows`)
    assert.ok(svg.includes('viewBox="0 0 350 230"'), `viewBox for ${n} rows`)
  }
})
