import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { main } from '../src/index.js'

const graphResponse = { data: { user: {
  repositories: { nodes: [
    { stargazerCount: 10, languages: { edges: [
      { size: 300, node: { name: 'Go', color: '#00ADD8' } },
      { size: 100, node: { name: 'Shell', color: '#89e051' } },
    ] } },
    { stargazerCount: 5, languages: { edges: [
      { size: 50, node: { name: 'Go', color: '#00ADD8' } },
    ] } },
  ] },
  pullRequests: { totalCount: 7 },
  issues: { totalCount: 3 },
} } }

function fakeFetch() {
  return async (url) => ({
    ok: true,
    status: 200,
    json: async () => (url.includes('/graphql') ? graphResponse : { total_count: 42 }),
  })
}

test('main writes both svg files into outDir', async () => {
  const outDir = mkdtempSync(join(tmpdir(), 'cards-'))
  await main({ token: 'tok', login: 'regancz', outDir, fetchImpl: fakeFetch() })

  const stats = readFileSync(join(outDir, 'github-stats.svg'), 'utf8')
  const langs = readFileSync(join(outDir, 'top-langs.svg'), 'utf8')
  assert.ok(stats.startsWith('<svg'))
  assert.ok(langs.startsWith('<svg'))
})

test('main creates outDir when missing', async () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'cards-')), 'nested', 'assets')
  await main({ token: 'tok', login: 'regancz', outDir, fetchImpl: fakeFetch() })
  assert.ok(existsSync(join(outDir, 'github-stats.svg')))
})
