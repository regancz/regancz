import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeXml, formatCompact, percent } from '../src/svg.js'

test('escapeXml escapes all five specials', () => {
  assert.equal(escapeXml('a<b>&"c\''), 'a&lt;b&gt;&amp;&quot;c&#39;')
})
test('formatCompact boundary values', () => {
  assert.equal(formatCompact(0), '0')
  assert.equal(formatCompact(999), '999')
  assert.equal(formatCompact(1000), '1k')
  assert.equal(formatCompact(1234), '1.2k')
  assert.equal(formatCompact(999949), '999.9k')
  assert.equal(formatCompact(1234567), '1.2m')
})
test('percent rounding and zero total', () => {
  assert.equal(percent(50, 100), '50%')
  assert.equal(percent(1, 3), '33.3%')
  assert.equal(percent(0, 0), '0%')
})
