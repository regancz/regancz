// GitHub API 网络层：一次 GraphQL + 一次 commit search，组合纯函数产出卡片数据

import { extractStats, aggregateLanguages } from './data.js'

const GRAPHQL_QUERY = `
query ($login: String!) {
  user(login: $login) {
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
      nodes {
        stargazerCount
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
    pullRequests { totalCount }
    issues { totalCount }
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

  const searchRes = await check(await fetchImpl(`https://api.github.com/search/commits?q=author:${login}`, {
    headers: { ...auth, Accept: 'application/vnd.github+json' },
  }), 'commit search')
  const searchJson = await searchRes.json()

  return {
    stats: extractStats(login, graphJson.data, searchJson.total_count),
    langs: aggregateLanguages(graphJson.data.user.repositories.nodes),
  }
}
