// Top Languages 卡片渲染（dracula 风格，350×230 固定高，每行名称+百分比+进度条）

import { escapeXml, percent } from './svg.js'

const BG = '#282a36'
const TEXT = '#f8f8f2'
const ACCENT = '#bd93f9'
const MUTED = '#6272a4'
const HEIGHT = 230 // 与 stats 卡等高，保证并排对齐
const ROW_H = 26
const BAR_MAX = 302 // 350 - 2*24 边距

/**
 * @param {import('./data.js').Lang[]} langs 按 bytes 降序的语言列表
 * @param {{ limit?: number }} [opts] 默认渲染前 6 行
 * @returns {string} SVG 字符串
 */
export function renderLangsCard(langs, opts = {}) {
  const limit = opts.limit ?? 6
  const rows = langs.slice(0, limit)

  if (rows.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="350" height="${HEIGHT}" viewBox="0 0 350 ${HEIGHT}" role="img" aria-label="Top Languages">
  <rect x="0" y="0" width="350" height="${HEIGHT}" rx="10" fill="${BG}"/>
  <text x="24" y="38" font-size="18" font-weight="700" fill="${ACCENT}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">Top Languages</text>
  <text x="24" y="72" font-size="13" fill="${MUTED}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">No language data</text>
</svg>`
  }

  const total = langs.reduce((sum, l) => sum + l.bytes, 0)

  const rowSvg = rows.map((lang, i) => {
    const y = 62 + i * ROW_H
    const pct = percent(lang.bytes, total)
    const barW = total === 0 ? 0 : Math.round((lang.bytes / total) * BAR_MAX)
    const color = lang.color ?? MUTED
    return `  <text x="24" y="${y}" font-size="13" fill="${TEXT}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">${escapeXml(lang.name)}</text>
  <text x="326" y="${y}" font-size="11" text-anchor="end" fill="${MUTED}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">${escapeXml(pct)}</text>
  <rect x="24" y="${y + 6}" width="${BAR_MAX}" height="8" rx="4" fill="${MUTED}" opacity="0.25"/>
  <rect x="24" y="${y + 6}" width="${barW}" height="8" rx="4" fill="${escapeXml(color)}"/>`
  }).join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="350" height="${HEIGHT}" viewBox="0 0 350 ${HEIGHT}" role="img" aria-label="Top Languages">
  <rect x="0" y="0" width="350" height="${HEIGHT}" rx="10" fill="${BG}"/>
  <text x="24" y="38" font-size="18" font-weight="700" fill="${ACCENT}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">Top Languages</text>
${rowSvg}
</svg>`
}
