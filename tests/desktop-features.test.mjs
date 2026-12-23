import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'

const bundle = buildSync({
  stdin: {
    contents: `
      export { parseGitHubUrl, isKnownFrameBlockedHost, findMatchingProject } from "./src/lib/github-viewer.ts";
      export { generateQQReply, planQQReply, planNudgeReply, INITIAL_BUDDY_MEMORY, QQ_BUDDIES } from "./src/lib/qq-bot.ts";
      export { TTPLAYER_PRESET_SONGS, pickNextTrackIndex, formatPlayerTime } from "./src/lib/ttplayer-tracks.ts";
    `,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
}).outputFiles[0].text

const mod = { exports: {} }
new Function('module', 'exports', bundle)(mod, mod.exports)
const {
  parseGitHubUrl,
  isKnownFrameBlockedHost,
  findMatchingProject,
  generateQQReply,
  planQQReply,
  planNudgeReply,
  INITIAL_BUDDY_MEMORY,
  QQ_BUDDIES,
  TTPLAYER_PRESET_SONGS,
  pickNextTrackIndex,
  formatPlayerTime,
} = mod.exports

test('parseGitHubUrl parses user profiles and repositories cleanly', () => {
  assert.deepEqual(parseGitHubUrl('https://github.com/lewismessthecode'), {
    kind: 'profile',
    owner: 'lewismessthecode',
  })
  assert.deepEqual(parseGitHubUrl('https://github.com/lewismessthecode/BioinfoFlow.git'), {
    kind: 'repo',
    owner: 'lewismessthecode',
    repo: 'BioinfoFlow',
  })
  assert.equal(parseGitHubUrl('https://github.com/trending'), null)
  assert.equal(parseGitHubUrl('https://bioinfoflow.com/'), null)
})

test('isKnownFrameBlockedHost flags frame-blocked domains and allows embeddable sites', () => {
  assert.equal(isKnownFrameBlockedHost('https://github.com/lewismessthecode/binna-ios'), true)
  assert.equal(isKnownFrameBlockedHost('https://www.google.com/search?q=test'), true)
  assert.equal(isKnownFrameBlockedHost('https://bioinfoflow.com/'), false)
  assert.equal(isKnownFrameBlockedHost('about:home'), false)
})

test('findMatchingProject locates local project entries by owner/repo', () => {
  const projects = [
    { title: 'BioinfoFlow', description: 'Bio', tags: [], body: '', github: 'https://github.com/lewismessthecode/BioinfoFlow' },
  ]
  const match = findMatchingProject(projects, 'lewismessthecode', 'bioinfoflow')
  assert.equal(match?.title, 'BioinfoFlow')
})

test('generateQQReply provides nostalgic contextual replies for classic buddies', () => {
  const qzoneReply = generateQQReply('xingkong', '帮踩下空间')
  assert.match(qzoneReply, /空间/)

  const musicReply = generateQQReply('prince', '千千静听好听吗')
  assert.match(musicReply, /千千静听/)

  const groupReply = generateQQReply('classgroup', '玩游戏去')
  assert.match(groupReply, /Games/)
})

test('planQQReply simulates realistic delays, buddy statuses, and non-repeating dialogue', () => {
  const plan1 = planQQReply('xingkong', '你在干嘛呀', INITIAL_BUDDY_MEMORY, () => 0)
  assert.equal(plan1.messages.length, 1)
  assert.ok(plan1.messages[0].readDelayMs >= 700)
  assert.ok(plan1.messages[0].typingDurationMs >= 1200)

  const plan2 = planQQReply(
    'xingkong',
    '你又在干嘛呢',
    { ...INITIAL_BUDDY_MEMORY, turnCount: 1, usedTemplateIds: plan1.usedTemplateId ? [plan1.usedTemplateId] : [] },
    () => 0,
  )
  assert.notEqual(plan2.messages[0].text, plan1.messages[0].text)

  const awayPlan = planQQReply('prince', '在不在', INITIAL_BUDDY_MEMORY, () => 0)
  assert.equal(awayPlan.messages.length, 2)
  assert.equal(awayPlan.messages[0].isAutoReply, true)
  assert.match(awayPlan.messages[0].text, /自动回复/)

  assert.notEqual(planNudgeReply('xingkong', 0).text, planNudgeReply('xingkong', 1).text)
  assert.notEqual(planNudgeReply('xingkong', 1).text, planNudgeReply('xingkong', 2).text)
})

test('TTPlayer playlist covers 2000s Chinese and Western classics and non-repeating shuffle', () => {
  assert.ok(TTPLAYER_PRESET_SONGS.length >= 17)
  assert.ok(TTPLAYER_PRESET_SONGS.some((s) => s.title === '江南'))
  assert.ok(TTPLAYER_PRESET_SONGS.some((s) => s.title === 'In The End'))

  const seen = new Set([0])
  let cur = 0
  for (let i = 0; i < 6; i += 1) {
    const next = pickNextTrackIndex(cur, 7, 'shuffle', Array.from(seen), () => 0)
    assert.equal(seen.has(next), false)
    seen.add(next)
    cur = next
  }
  assert.equal(seen.size, 7)
  assert.equal(pickNextTrackIndex(2, 5, 'list'), 3)
  assert.equal(pickNextTrackIndex(2, 5, 'single'), 2)
  assert.equal(formatPlayerTime(125), '02:05')
  assert.ok(QQ_BUDDIES.length >= 7)
})
