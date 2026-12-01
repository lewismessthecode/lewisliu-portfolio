import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const { Sim } = load(`export { Sim } from './src/apps/pinball/sim.ts'`)

/** Simple autoplayer: flip when a falling ball reaches a flipper, relaunch from the lane. */
function autoplay(sim, seconds) {
  for (let f = 0; f < seconds * 60; f++) {
    for (const side of [0, 1]) {
      sim.setFlipper(side, sim.balls.some((b) => {
        const p = b.body.getPosition()
        const v = b.body.getLinearVelocity()
        return p.y > 37 && p.y < 42 && v.y > 1.5 && (side ? p.x > 15 && p.x < 22 : p.x > 7 && p.x < 14.5)
      }))
    }
    const resting = sim.balls.some((b) => b.body.getPosition().x > 28.4 && b.body.getPosition().y > 45 && Math.abs(b.body.getLinearVelocity().y) < 0.5)
    if (resting) {
      sim.setPlunger(true)
      for (let k = 0; k < 50; k++) sim.step(1 / 60)
      sim.setPlunger(false)
    }
    sim.step(1 / 60)
    if (sim.state === 'over') break
  }
}

function snapshot(sim) {
  return { score: sim.score, ball: sim.ballNo, missions: sim.missions, balls: sim.balls.map((b) => [b.body.getPosition().x.toFixed(4), b.body.getPosition().y.toFixed(4)]) }
}

test('a game starts with Space and the plunger launches the ball up the lane', () => {
  const sim = new Sim(1)
  assert.equal(sim.state, 'attract')
  sim.setPlunger(true)
  assert.equal(sim.state, 'plunger')
  sim.setPlunger(true)
  for (let i = 0; i < 60; i++) sim.step(1 / 60)
  sim.setPlunger(false)
  assert.equal(sim.state, 'play')
  for (let i = 0; i < 20; i++) sim.step(1 / 60)
  assert.ok(sim.balls[0].body.getPosition().y < 30, 'ball travelled up the plunger lane')
})

test('flippers swing up to their limit when pressed', () => {
  const sim = new Sim(1)
  sim.setPlunger(true)
  const rest = sim.flipperPose(0).angle
  sim.setFlipper(0, true)
  for (let i = 0; i < 10; i++) sim.step(1 / 60)
  assert.ok(sim.flipperPose(0).angle < rest - 0.8, 'left flipper rotated up')
})

test('the simulation is deterministic for identical inputs', () => {
  const a = new Sim(7)
  const b = new Sim(7)
  a.setPlunger(true)
  b.setPlunger(true)
  autoplay(a, 30)
  autoplay(b, 30)
  assert.deepEqual(snapshot(a), snapshot(b))
})

test('autoplay scores, triggers table features and never gets stuck', () => {
  const sim = new Sim(4)
  sim.setPlunger(true)
  const seen = new Set()
  let lastScore = -1
  let stalls = 0
  for (let t = 0; t < 90; t++) {
    autoplay(sim, 1)
    for (const e of sim.drainEvents()) seen.add(e)
    if (sim.score === lastScore && sim.state === 'play') stalls++
    else stalls = 0
    lastScore = sim.score
    assert.ok(stalls < 15, `score stalled for 15s at ${JSON.stringify(snapshot(sim))}`)
    if (sim.state === 'over') break
  }
  assert.ok(sim.score > 1000, `score ${sim.score}`)
  for (const e of ['bumper', 'sling', 'flip', 'launch']) assert.ok(seen.has(e), `saw ${e}`)
})

test('three drained balls end the game; ball save gives one back', () => {
  const sim = new Sim(3)
  sim.setPlunger(true)
  // Drop the ball straight down the middle (between the flippers) without flipping.
  const drop = () => {
    for (const b of sim.balls) {
      b.body.setPosition({ x: 14.7, y: 44 })
      b.body.setLinearVelocity({ x: 0, y: 5 })
    }
    for (let i = 0; i < 120; i++) sim.step(1 / 60)
  }
  sim.state = 'play'
  sim.ballSave = 5
  drop()
  assert.equal(sim.ballNo, 1, 'ball save returned the ball')
  for (let n = 0; n < 3; n++) {
    sim.state = 'play'
    sim.ballSave = 0
    drop()
  }
  assert.equal(sim.state, 'over')
})

test('three quick nudges tilt the machine and disable the flippers', () => {
  const sim = new Sim(5)
  sim.setPlunger(true)
  sim.state = 'play'
  sim.nudge()
  sim.nudge()
  sim.nudge()
  assert.equal(sim.tilted, true)
  const rest = sim.flipperPose(0).angle
  sim.setFlipper(0, true)
  for (let i = 0; i < 10; i++) sim.step(1 / 60)
  assert.ok(Math.abs(sim.flipperPose(0).angle - rest) < 0.05)
})
