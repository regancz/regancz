// GitHub Stats 卡片渲染（dracula 风格，450×230，2×2 统计网格）

import { escapeXml, formatCompact } from './svg.js'

const BG = '#282a36'
const TEXT = '#f8f8f2'
const ACCENT = '#bd93f9'
const MUTED = '#6272a4'

// 极简内联图标：star / commit / pr / issue（16×16 viewBox 内的路径）
const ICONS = {
  star: `<path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5L8 11.9 4 14l.8-4.5L1.5 6.3l4.5-.6z" fill="${ACCENT}"/>`,
  commit: `<circle cx="8" cy="8" r="3" fill="none" stroke="${ACCENT}" stroke-width="1.5"/><path d="M8 1v4M8 11v4" stroke="${ACCENT}" stroke-width="1.5"/>`,
  pr: `<circle cx="4" cy="3.5" r="1.8" fill="none" stroke="${ACCENT}" stroke-width="1.4"/><circle cx="4" cy="12.5" r="1.8" fill="none" stroke="${ACCENT}" stroke-width="1.4"/><circle cx="12" cy="12.5" r="1.8" fill="none" stroke="${ACCENT}" stroke-width="1.4"/><path d="M4 5.3v5.4M12 10.7V8c0-1.5-1-2.5-2.5-2.5H7" stroke="${ACCENT}" stroke-width="1.4" fill="none"/>`,
  issue: `<circle cx="8" cy="8" r="5.5" fill="none" stroke="${ACCENT}" stroke-width="1.5"/><circle cx="8" cy="8" r="1.5" fill="${ACCENT}"/>`,
}

/**
 * @param {import('./data.js').Stats} stats
 * @returns {string} SVG 字符串
 */
export function renderStatsCard(stats) {
  const cells = [
    { icon: ICONS.star, label: 'Total Stars', value: formatCompact(stats.totalStars) },
    { icon: ICONS.commit, label: 'Commits', value: formatCompact(stats.totalCommits) },
    { icon: ICONS.pr, label: 'Pull Requests', value: formatCompact(stats.totalPRs) },
    { icon: ICONS.issue, label: 'Issues', value: formatCompact(stats.totalIssues) },
  ]
  // 2×2 网格：列 x = 40 / 250，行 y = 112 / 182（行距 70 吃掉新增高度）
  const cellSvg = cells.map((c, i) => {
    const x = i % 2 === 0 ? 40 : 250
    const y = i < 2 ? 112 : 182
    return `<g transform="translate(${x} ${y})">
  <svg x="0" y="-16" width="18" height="18" viewBox="0 0 16 16">${c.icon}</svg>
  <text x="24" y="0" font-size="24" font-weight="700" fill="${TEXT}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">${escapeXml(c.value)}</text>
  <text x="24" y="20" font-size="12" fill="${MUTED}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">${escapeXml(c.label)}</text>
</g>`
  }).join('\n')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="450" height="230" viewBox="0 0 450 230" role="img" aria-label="${escapeXml(stats.login)}'s GitHub Stats">
  <rect x="0" y="0" width="450" height="230" rx="10" fill="${BG}"/>
  <text x="24" y="46" font-size="20" font-weight="700" fill="${ACCENT}" font-family="Segoe UI, Ubuntu, Helvetica, Arial, sans-serif">${escapeXml(stats.login)}'s GitHub Stats</text>
${cellSvg}
</svg>`
}
