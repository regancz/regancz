// GitHub API 网络层：一次 GraphQL（公开仓库）+ 三次 search（钉死 is:public），组合纯函数产出卡片数据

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

/**
 * @param {string} token GitHub token（GITHUB_TOKEN）
 * @param {string} login 目标用户名
 * @param {typeof fetch} [fetchImpl] 可注入的 fetch（测试用）
 * @returns {Promise<{ stats: import('./data.js').Stats, langs: import('./data.js').Lang[] }>}
 */
export async function fetchAccountData(token, login, fetchImpl = globalThis.fetch) {
  if (!token) throw new Error('GITHUB_TOKEN is required')

  const auth = { Authorization: `Bearer ${token}` }
  const check = async (res, what) => {
    if (!res.ok) throw new Error(`${what} failed: HTTP ${res.status}`)
    return res
  }

  const graphRes = await check(await fetchImpl('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login } }),
  }), 'GraphQL query')
  const graphJson = await graphRes.json()
  if (graphJson.errors) throw new Error(`GraphQL query failed: ${graphJson.errors[0]?.message}`)

  // search 查询统一钉死 is:public：token 可见性不同（PAT 见私有、GITHUB_TOKEN 不见）也不会漂移
  const searchTotal = async (endpoint, q, what) => {
    const res = await check(await fetchImpl(
      `https://api.github.com/search/${endpoint}?q=${encodeURIComponent(`author:${login} is:public ${q}`)}`,
      { headers: { ...auth, Accept: 'application/vnd.github+json' } },
    ), what)
    return (await res.json()).total_count
  }

  // 刷新提交（workflow 自动提交、作者同为 login）会推高 commit 计数导致每次运行
  // 数据必变、空提交防线失效，故按提交信息短语把它从卡片数字中减去（仍计入贡献图）。
  const [totalCommits, refreshCommits] = await Promise.all([
    searchTotal('commits', '', 'commit search'),
    searchTotal('commits', `"${REFRESH_COMMIT_MESSAGE}"`, 'refresh commit search'),
  ])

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
