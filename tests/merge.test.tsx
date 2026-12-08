import { expect, test } from 'claude-code/testing'

const BAND = { plugin: 'usage-bar', component: 'AbovePrompt', props: { hasSurvey: false } } as const
const FUTURE1 = '2099-01-01T04:00:00Z'
const FUTURE2 = '2099-01-03T12:00:00Z'

test('週の数字が届かない回があっても、週の表示は残る', async ($, on) => {
  const kv = new Map<string, unknown>()
  on('store.get', (_, e: any) => ({ value: kv.get(e.key) }))
  on('store.set', (_, e: any) => { kv.set(e.key, JSON.parse(JSON.stringify(e.value))); return { value: { isSet: true, version: 1 } } })
  on('clock.now', () => ({ value: Date.parse('2026-12-08T00:00:00Z') }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [
    { kind: 'five_hour', percentUsed: 12, resetsAt: FUTURE1 },
    { kind: 'seven_day', percentUsed: 30, resetsAt: FUTURE2 },
  ] } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.session.measure({ context: {} as any, rateLimits: [{ kind: 'five_hour', percentUsed: 40, resetsAt: FUTURE1 }], changed: ['rateLimits'] })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as any)
  expect((await ui.find({ type: 'Text', text: /^週 $/ }))?.text).toBe('週 ')
  expect((await ui.find({ type: 'Text', text: /40%/ }))?.text).toContain('40%')
  await ui.unmount()
})
