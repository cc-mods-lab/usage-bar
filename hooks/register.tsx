import type { EngineInterface, Register } from 'claude-code'

import type { Limit } from '../types'

// 窓ごと（5時間・週）に最後に分かった値を、セッションをまたいで $.store に残す。
// 届いた数字に一部の窓しか入っていなくても、ほかの窓の表示が消えないようにする。
const STORE_KEY = 'limits'

const LABEL: Record<string, string> = { five_hour: '5時間', seven_day: '週', spend_limit: '上限' }
const ORDER = ['five_hour', 'seven_day', 'spend_limit']

function bar(p: number): string {
  const n = Math.max(0, Math.min(10, Math.round(p / 10)))
  return '█'.repeat(n) + '░'.repeat(10 - n)
}

function resetText(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const j = new Date(d.getTime() + 9 * 3600 * 1000) // 日本時間で表示
  const hh = String(j.getUTCHours()).padStart(2, '0')
  const mm = String(j.getUTCMinutes()).padStart(2, '0')
  return `${j.getUTCMonth() + 1}/${j.getUTCDate()} ${hh}:${mm}に回復`
}

function color(p: number): string {
  if (p >= 85) return 'error'
  if (p >= 60) return 'warning'
  return 'success'
}

function toList(v: unknown): Limit[] {
  return Array.isArray(v) ? (v as Limit[]).filter(l => l && typeof l.kind === 'string') : []
}

// 回復時刻を過ぎた窓は、もう古い数字なので捨てる
function fresh(ls: Limit[], now: number): Limit[] {
  return ls.filter(l => {
    if (!l.resetsAt) return true
    const t = new Date(l.resetsAt).getTime()
    return isNaN(t) || t > now
  })
}

async function save($: EngineInterface, incoming: readonly Limit[]): Promise<void> {
  if (incoming.length === 0) return
  const now = await $.clock.now()
  const byKind = new Map<string, Limit>()
  for (const l of fresh(toList(await $.store.get(STORE_KEY)), now)) byKind.set(l.kind, l)
  for (const l of incoming) byKind.set(l.kind, { kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt })
  await $.store.set(STORE_KEY, [...byKind.values()])
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    const u = await $.session.usage()
    await save($, u.rateLimits)
    return r
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) await save($, e.rateLimits)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const now = await $.clock.now()
    const ls = fresh(toList(await $.store.get(STORE_KEY)), now)
    if (ls.length === 0) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const sorted = [...ls].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
    return (
      <Box>
        <Text dimColor>利用枠 </Text>
        {sorted.map((l, i) => (
          <Text key={l.kind}>
            {i > 0 ? <Text dimColor> ｜ </Text> : null}
            <Text dimColor>{LABEL[l.kind] ?? l.kind} </Text>
            <Text color={color(l.percentUsed)}>{bar(l.percentUsed)} {Math.round(l.percentUsed)}%</Text>
            <Text dimColor>{l.resetsAt ? `（${resetText(l.resetsAt)}）` : ''}</Text>
          </Text>
        ))}
      </Box>
    )
  })
}
