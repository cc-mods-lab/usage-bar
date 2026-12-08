import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'usage-bar', key: 'limits' } as const, [] as Limit[])

const LABEL: Record<string, string> = { five_hour: '5時間', seven_day: '週', spend_limit: '上限' }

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

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    const u = await $.session.usage()
    await update($, limits, () => u.rateLimits.map(l => ({ ...l })))
    return r
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      await update($, limits, () => e.rateLimits.map(l => ({ ...l })))
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const ls = await read($, limits)
    if (e.props.hasSurvey || ls.length === 0) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const order = ['five_hour', 'seven_day', 'spend_limit']
    const sorted = [...ls].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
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
