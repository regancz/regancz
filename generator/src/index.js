// CLI 入口：拉取数据 → 渲染两张卡 → 写入 assets/

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { fetchAccountData } from './fetch.js'
import { renderStatsCard } from './stats-card.js'
import { renderLangsCard } from './langs-card.js'

/**
 * @param {{ token: string, login?: string, outDir: string, fetchImpl?: typeof fetch }} opts
 * @returns {Promise<void>}
 */
export async function main({ token, login = 'regancz', outDir, fetchImpl }) {
  const { stats, langs } = await fetchAccountData(token, login, fetchImpl)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'github-stats.svg'), renderStatsCard(stats))
  writeFileSync(join(outDir, 'top-langs.svg'), renderLangsCard(langs))
}

// 仅当被直接执行时走 CLI（被测试导入时不触发）
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
  main({
    token: process.env.GITHUB_TOKEN,
    login: process.env.GITHUB_LOGIN ?? 'regancz',
    outDir: join(repoRoot, 'assets'),
  }).catch((err) => {
    console.error(err.message ?? err)
    process.exit(1)
  })
}
