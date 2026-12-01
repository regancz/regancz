// SVG 转义与数字格式化（纯函数）

/** 转义 XML 特殊字符；& 最先替换，避免二次转义 */
export function escapeXml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** 紧凑数字：<1000 原样；<1e6 → x.xk（去尾 .0）；否则 x.xm */
export function formatCompact(n) {
  if (n < 1000) return String(n)
  const trim = (v) => v.toFixed(1).replace(/\.0$/, '')
  return n < 1e6 ? `${trim(n / 1000)}k` : `${trim(n / 1e6)}m`
}

/** 百分比：total 为 0 → "0%"；否则保留 1 位小数去尾 .0 */
export function percent(part, total) {
  if (total === 0) return '0%'
  return `${((part / total) * 100).toFixed(1).replace(/\.0$/, '')}%`
}
