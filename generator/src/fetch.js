// GitHub API 网络层：一次 GraphQL（公开仓库）+ 四次 search（钉死 is:public），组合纯函数产出卡片数据

import { extractStats, aggregateLanguages } from './data.js'

// 与 .github/workflows/generate-cards.yml 的 commit message 保持一致
// （由 fetch.test.js 的一致性测试守卫）
export const REFRESH_COMMIT_MESSAGE = 'chore: refresh stats cards'

const GRAPHQL_QUERY = `
query ($login: String!) {
  user(login: $login) {
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      nodes {
        stargazerCount
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}
`

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// search API 的 403/429 多为 secondary rate limit（并发突发即触发，2026-12-16 日跑曾因此失败），
// 5xx 为偶发抖动：按 Retry-After 退避重试，避免每日 cron 因单次抖动整跑失败。
const RETRYABLE_STATUSES = new Set([403, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3

async function requestJson(fetchImpl, url, opts, what, sleepImpl) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetchImpl(url, opts)
    if (res.ok) return res.json()
    let bodyText = ''
    if (typeof res.text === 'function') {
      try { bodyText = (await res.text()) || '' } catch { bodyText = '' }
    }
    if (typeof bodyText !== 'string') bodyText = JSON.stringify(bodyText) ?? ''
    const detail = bodyText ? `: ${bodyText.slice(0, 200)}` : ''
    if (!RETRYABLE_STATUSES.has(res.status) || attempt >= MAX_ATTEMPTS) {
      throw new Error(`${what} failed: HTTP ${res.status}${detail}`)
    }
    const retryAfter = Number(res.headers?.get?.('retry-after'))
    await sleepImpl(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : attempt * 2000)
  }
}

/**
 * @param {string} token GitHub token（GITHUB_TOKEN）
 * @param {string} login 目标用户名
 * @param {typeof fetch} [fetchImpl] 可注入的 fetch（测试用）
 * @param {(ms: number) => Promise<void>} [sleepImpl] 可注入的退避等待（测试用）
 * @returns {Promise<{ stats: import('./data.js').Stats, langs: import('./data.js').Lang[] }>}
 */
export async function fetchAccountData(token, login, fetchImpl = globalThis.fetch, sleepImpl = sleep) {
  if (!token) throw new Error('GITHUB_TOKEN is required')

  const auth = { Authorization: `Bearer ${token}` }

  const graphJson = await requestJson(fetchImpl, 'https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login } }),
  }, 'GraphQL query', sleepImpl)
  if (graphJson.errors) throw new Error(`GraphQL query failed: ${graphJson.errors[0]?.message}`)

  // search 查询统一钉死 is:public：token 可见性不同（PAT 见私有、GITHUB_TOKEN 不见）也不会漂移
  const searchTotal = async (endpoint, q, what) => {
    const json = await requestJson(fetchImpl,
      `https://api.github.com/search/${endpoint}?q=${encodeURIComponent(`author:${login} is:public ${q}`)}`,
      { headers: { ...auth, Accept: 'application/vnd.github+json' } },
      what, sleepImpl)
    return json.total_count
  }

  // 刷新提交（workflow 自动提交、作者同为 login）会推高 commit 计数导致每次运行
  // 数据必变、空提交防线失效，故按提交信息短语把它从卡片数字中减去（仍计入贡献图）。
  // 四个 search 串行执行：search API 对并发请求会甩 secondary rate limit（403）。
  const totalCommits = await searchTotal('commits', '', 'commit search')
  const refreshCommits = await searchTotal('commits', `"${REFRESH_COMMIT_MESSAGE}"`, 'refresh commit search')

  const totals = {
    commits: Math.max(0, totalCommits - refreshCommits),
    prs: await searchTotal('issues', 'is:pr', 'PR search'),
    issues: await searchTotal('issues', 'is:issue', 'issue search'),
  }

  return {
    stats: extractStats(login, graphJson.data.user.repositories.nodes, totals),
    langs: aggregateLanguages(graphJson.data.user.repositories.nodes),
  }
}
