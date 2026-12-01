import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fetchAccountData, REFRESH_COMMIT_MESSAGE } from '../src/fetch.js'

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
} } }

function fakeFetch() {
  const calls = []
  const impl = async (url, opts) => {
    calls.push({ url, opts })
    const decoded = decodeURIComponent(url)
    let body
    if (url.includes('/graphql')) body = graphResponse
    else if (url.includes('/search/commits')) {
      body = decoded.includes('chore: refresh stats cards') ? { total_count: 2 } : { total_count: 42 }
    } else if (decoded.includes('is:pr')) body = { total_count: 7 }
    else body = { total_count: 3 } // is:issue
    return { ok: true, status: 200, json: async () => body }
  }
  impl.calls = calls
  return impl
}

test('fetchAccountData subtracts self-refresh commits from the commits stat', async () => {
  const impl = fakeFetch()
  const out = await fetchAccountData('tok', 'regancz', impl)
  assert.deepEqual(out, {
    // 42 total − 2 refresh commits = 40 real commits
    stats: { login: 'regancz', totalStars: 15, totalCommits: 40, totalPRs: 7, totalIssues: 3 },
    langs: [
      { name: 'Go', color: '#00ADD8', bytes: 350 },
      { name: 'Shell', color: '#89e051', bytes: 100 },
    ],
  })
  // 一次 GraphQL + 四次 search（commits 总数 / 刷新短语 / prs / issues）
  assert.equal(impl.calls.length, 5)
  for (const c of impl.calls) {
    assert.equal(c.opts.headers.Authorization, 'Bearer tok')
  }
})

test('fetchAccountData pins public-only visibility across tokens', async () => {
  const impl = fakeFetch()
  await fetchAccountData('tok', 'regancz', impl)
  const [graph, ...searches] = impl.calls
  // GraphQL 只取公开仓库
  assert.ok(graph.opts.body.includes('privacy: PUBLIC'))
  // 所有 search 查询都钉死 is:public 且限定 author
  for (const c of searches) {
    const q = decodeURIComponent(c.url).replace(/\+/g, ' ')
    assert.ok(q.includes('is:public'), `missing is:public in ${c.url}`)
    assert.ok(q.includes('author:regancz'), `missing author in ${c.url}`)
  }
  const urls = searches.map((c) => decodeURIComponent(c.url))
  // 刷新提交短语查询与 workflow 的 commit message 一致
  assert.ok(urls.some((u) => u.includes('/search/commits') && u.includes('chore: refresh stats cards')))
  assert.ok(urls.some((u) => u.includes('/search/commits') && !u.includes('chore: refresh stats cards')))
  assert.ok(urls.some((u) => u.includes('/search/issues') && u.includes('is:pr')))
  assert.ok(urls.some((u) => u.includes('/search/issues') && u.includes('is:issue')))
})

test('fetchAccountData never returns negative commits on count race', async () => {
  const impl = async (url) => {
    const decoded = decodeURIComponent(url)
    let body
    if (url.includes('/graphql')) body = graphResponse
    else if (url.includes('/search/commits')) {
      body = decoded.includes('chore: refresh stats cards') ? { total_count: 5 } : { total_count: 3 }
    } else body = { total_count: 0 }
    return { ok: true, status: 200, json: async () => body }
  }
  const out = await fetchAccountData('tok', 'regancz', impl)
  assert.equal(out.stats.totalCommits, 0)
})

test('fetchAccountData rejects empty token', async () => {
  await assert.rejects(() => fetchAccountData('', 'regancz', fakeFetch()), /GITHUB_TOKEN/)
})

test('workflow commit message matches REFRESH_COMMIT_MESSAGE', () => {
  const yml = readFileSync(new URL('../../.github/workflows/generate-cards.yml', import.meta.url), 'utf8')
  assert.ok(
    yml.includes(`git commit -m "${REFRESH_COMMIT_MESSAGE}"`),
    'generate-cards.yml commit message must equal REFRESH_COMMIT_MESSAGE, or refresh commits re-enter the stat and the no-empty-commit defense silently breaks',
  )
})

test('fetchAccountData throws with HTTP status on !ok response', async () => {
  const bad = async () => ({ ok: false, status: 500, statusText: 'ISE', json: async () => ({}) })
  await assert.rejects(() => fetchAccountData('tok', 'regancz', bad), /500/)
})
