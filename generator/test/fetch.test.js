import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchAccountData } from '../src/fetch.js'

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

function fakeFetch(graph = graphResponse, commits = { total_count: 42 }) {
  const calls = []
  const impl = async (url, opts) => {
    calls.push({ url, opts })
    const body = url.includes('/graphql') ? graph : commits
    return { ok: true, status: 200, json: async () => body }
  }
  impl.calls = calls
  return impl
}

test('fetchAccountData combines GraphQL stats and commit search', async () => {
  const impl = fakeFetch()
  const out = await fetchAccountData('tok', 'regancz', impl)
  assert.deepEqual(out, {
    stats: { login: 'regancz', totalStars: 15, totalCommits: 42, totalPRs: 7, totalIssues: 3 },
    langs: [
      { name: 'Go', color: '#00ADD8', bytes: 350 },
      { name: 'Shell', color: '#89e051', bytes: 100 },
    ],
  })
  assert.equal(impl.calls.length, 2)
  assert.ok(impl.calls[0].url.includes('/graphql'))
  assert.ok(impl.calls[1].url.includes('/search/commits?q=author:regancz'))
  for (const c of impl.calls) {
    assert.equal(c.opts.headers.Authorization, 'Bearer tok')
  }
})

test('fetchAccountData rejects empty token', async () => {
  await assert.rejects(() => fetchAccountData('', 'regancz', fakeFetch()), /GITHUB_TOKEN/)
})

test('fetchAccountData throws with HTTP status on !ok response', async () => {
  const bad = async () => ({ ok: false, status: 500, statusText: 'ISE', json: async () => ({}) })
  await assert.rejects(() => fetchAccountData('tok', 'regancz', bad), /500/)
})
