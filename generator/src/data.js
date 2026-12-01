// 统计聚合（纯函数）

/**
 * @typedef {{ login: string, totalStars: number, totalCommits: number, totalPRs: number, totalIssues: number }} Stats
 * @typedef {{ name: string, color: string|null, bytes: number }} Lang
 */

/**
 * 从公开仓库节点 + search 总数提取统计卡片数据。
 * 计数一律来自钉死 `is:public` 的 search 查询，保证跨 token 可见性一致。
 * @param {string} login
 * @param {object[]} repoNodes GraphQL repositories.nodes 数组（privacy: PUBLIC）
 * @param {{ commits: number, prs: number, issues: number }} totals search 查询的 total_count
 * @returns {Stats}
 */
export function extractStats(login, repoNodes, totals) {
  const totalStars = repoNodes.reduce((sum, r) => sum + r.stargazerCount, 0)
  return {
    login,
    totalStars,
    totalCommits: totals.commits,
    totalPRs: totals.prs,
    totalIssues: totals.issues,
  }
}

/**
 * 汇总各仓库语言字节数：同名合并求和、color 取首个非 null、bytes 降序、同 bytes 按 name 升序（确定性输出）。
 * @param {object[]} repoNodes GraphQL repositories.nodes 数组
 * @returns {Lang[]}
 */
export function aggregateLanguages(repoNodes) {
  /** @type {Map<string, Lang>} */
  const merged = new Map()
  for (const repo of repoNodes) {
    for (const edge of repo.languages.edges) {
      const { name, color } = edge.node
      const existing = merged.get(name)
      if (existing) {
        existing.bytes += edge.size
        if (existing.color === null && color !== null) existing.color = color
      } else {
        merged.set(name, { name, color, bytes: edge.size })
      }
    }
  }
  return [...merged.values()].sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
}
