import { Chain, Circle, Edge, Polygon, RevoluteJoint, Vec2, World, type Body, type Fixture } from 'planck'
import {
  archPoints,
  BALL_R,
  BUMPERS,
  DRAIN_Y,
  FLIPPERS,
  GATE,
  LANES,
  PLUNGER_START,
  RANK_AT,
  RANKS,
  SAUCER,
  SLINGSHOTS,
  TARGETS,
  WALLS,
} from './table'

/** Deterministic "Ship It!" pinball simulation. No DOM; driven by step() with a fixed timestep. */

type Tag =
  | { kind: 'wall' }
  | { kind: 'bumper'; i: number }
  | { kind: 'sling'; i: number; kick: boolean }
  | { kind: 'lane'; i: number }
  | { kind: 'target'; i: number }
  | { kind: 'saucer' }
  | { kind: 'flipper'; i: number }
  | { kind: 'ball' }
  | { kind: 'gate' }

export type SimEvent =
  | 'bumper'
  | 'sling'
  | 'lane'
  | 'target'
  | 'saucer'
  | 'drain'
  | 'launch'
  | 'flip'
  | 'tilt'
  | 'save'
  | 'multiball'
  | 'promote'
  | 'fixed'
  | 'gameover'
  | 'newball'

export interface Ball {
  readonly body: Body
  /** Remaining seconds the ball is held in the saucer. */
  hold: number
  /** Seconds the ball has been (almost) motionless — triggers a "ball search" kick. */
  still: number
}

const DT = 1 / 120
const GRAVITY = 40
const FLIP_SPEED = 20

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export class Sim {
  readonly world: World
  readonly flippers: Body[] = []
  readonly flipperJoints: RevoluteJoint[] = []
  balls: Ball[] = []
  state: 'attract' | 'plunger' | 'play' | 'over' = 'attract'
  score = 0
  ballNo = 1
  readonly ballsPerGame = 3
  lanes = [false, false, false]
  targets = [false, false, false, false]
  missions = 0
  rank = 0
  tilted = false
  ballSave = 0
  plungerCharge = 0
  plungerHeld = false
  flipperInput = [false, false]
  bumperFlash = [0, 0, 0]
  slingFlash = [0, 0]
  time = 0
  message: { text: string; ttl: number } | null = null
  events: SimEvent[] = []
  private nudges: number[] = []
  private contacts: Array<[Fixture, Fixture]> = []
  private acc = 0
  private readonly rng: () => number

  constructor(seed = 1998) {
    this.rng = mulberry32(seed)
    this.world = new World({ gravity: Vec2(0, GRAVITY) })
    this.build()
    // One-way gate at the top of the plunger lane: open for balls going up, solid for balls coming down.
    this.world.on('pre-solve', (contact) => {
      const a = contact.getFixtureA()
      const b = contact.getFixtureB()
      const gate = (a.getUserData() as Tag)?.kind === 'gate' ? a : (b.getUserData() as Tag)?.kind === 'gate' ? b : null
      if (!gate) return
      const ball = gate === a ? b : a
      if (ball.getBody().getLinearVelocity().y < 0) contact.setEnabled(false)
    })
    this.world.on('begin-contact', (contact) => {
      this.contacts.push([contact.getFixtureA(), contact.getFixtureB()])
    })
  }

  private build() {
    const ground = this.world.createBody()
    const wall = { friction: 0.05, restitution: 0.35, userData: { kind: 'wall' } satisfies Tag }
    ground.createFixture(new Chain(archPoints().map(([x, y]) => Vec2(x, y)), false), wall)
    for (const line of WALLS) ground.createFixture(new Chain(line.map(([x, y]) => Vec2(x, y)), false), wall)
    ground.createFixture(new Edge(Vec2(...GATE[0]), Vec2(...GATE[1])), { friction: 0, restitution: 0.2, userData: { kind: 'gate' } satisfies Tag })

    SLINGSHOTS.forEach((s, i) => {
      for (let e = 0; e < 3; e++) {
        const a = s.points[e]
        const b = s.points[(e + 1) % 3]
        ground.createFixture(new Edge(Vec2(...a), Vec2(...b)), { ...wall, userData: { kind: 'sling', i, kick: e === s.kickEdge } satisfies Tag })
      }
    })
    BUMPERS.forEach((b, i) => {
      ground.createFixture(new Circle(Vec2(...b.c), b.r), { restitution: 0.2, userData: { kind: 'bumper', i } satisfies Tag })
    })
    TARGETS.forEach((t, i) => {
      // Sloped caps so a ball can never rest on top of a target.
      const [cx, cy] = t.c
      const [hx, hy] = t.half
      ground.createFixture(
        new Polygon([Vec2(cx - hx, cy - hy - 0.5), Vec2(cx + hx, cy - hy), Vec2(cx + hx, cy + hy), Vec2(cx - hx, cy + hy + 0.5)]),
        { restitution: 0.3, userData: { kind: 'target', i } satisfies Tag },
      )
    })
    LANES.forEach((l, i) => {
      ground.createFixture(new Circle(Vec2(...l), 0.7), { isSensor: true, userData: { kind: 'lane', i } satisfies Tag })
    })
    ground.createFixture(new Circle(Vec2(...SAUCER.c), SAUCER.r * 0.6), { isSensor: true, userData: { kind: 'saucer' } satisfies Tag })

    FLIPPERS.forEach((f, i) => {
      const dir = f.side === 'left' ? 1 : -1
      const body = this.world.createDynamicBody({ position: Vec2(...f.pivot), angle: f.rest, bullet: true, gravityScale: 0 })
      const L = f.length * dir
      body.createFixture(
        new Polygon(dir > 0 ? [Vec2(0, -0.62), Vec2(L, -0.3), Vec2(L, 0.3), Vec2(0, 0.62)] : [Vec2(0, 0.62), Vec2(L, 0.3), Vec2(L, -0.3), Vec2(0, -0.62)]),
        { density: 1.5, friction: 0.4, restitution: 0.15, userData: { kind: 'flipper', i } satisfies Tag },
      )
      body.createFixture(new Circle(Vec2(0, 0), 0.62), { density: 1.5, friction: 0.4, userData: { kind: 'flipper', i } satisfies Tag })
      body.createFixture(new Circle(Vec2(L, 0), 0.3), { density: 1.5, friction: 0.4, userData: { kind: 'flipper', i } satisfies Tag })
      const lower = Math.min(f.rest, f.up)
      const upper = Math.max(f.rest, f.up)
      const joint = this.world.createJoint(
        new RevoluteJoint({ enableMotor: true, maxMotorTorque: 60000, motorSpeed: 0, enableLimit: true, lowerAngle: lower, upperAngle: upper }, ground, body, Vec2(...f.pivot)),
      ) as RevoluteJoint
      // Joint angle is relative to the initial (rest) angle.
      joint.setLimits(lower - f.rest, upper - f.rest)
      this.flippers.push(body)
      this.flipperJoints.push(joint)
    })
  }

  private addBall(x: number, y: number, vx = 0, vy = 0): Ball {
    const body = this.world.createDynamicBody({ position: Vec2(x, y), bullet: true })
    body.createFixture(new Circle(BALL_R), { density: 1, friction: 0.08, restitution: 0.25, userData: { kind: 'ball' } satisfies Tag })
    body.setLinearVelocity(Vec2(vx, vy))
    const ball = { body, hold: 0, still: 0 }
    this.balls.push(ball)
    return ball
  }

  private removeBall(ball: Ball) {
    this.world.destroyBody(ball.body)
    this.balls = this.balls.filter((b) => b !== ball)
  }

  private say(text: string, ttl = 2.2) {
    this.message = { text, ttl }
  }

  private add(points: number) {
    if (this.tilted) return
    this.score += points * (this.rank + 1)
  }

  get rankName(): string {
    return RANKS[this.rank]
  }

  // ─── Input ───

  newGame() {
    for (const b of [...this.balls]) this.removeBall(b)
    this.score = 0
    this.ballNo = 1
    this.missions = 0
    this.rank = 0
    this.lanes = [false, false, false]
    this.targets = [false, false, false, false]
    this.tilted = false
    this.nudges = []
    this.serve()
    this.say('PLAYER 1 READY')
  }

  private serve() {
    this.addBall(...PLUNGER_START)
    this.state = 'plunger'
    this.tilted = false
    this.events.push('newball')
  }

  setFlipper(side: 0 | 1, down: boolean) {
    if (this.flipperInput[side] === down) return
    this.flipperInput[side] = down
    if (down && !this.tilted && this.state !== 'attract' && this.state !== 'over') {
      this.events.push('flip')
      // Lane change: flippers rotate the lit rollover lanes.
      const l = this.lanes
      this.lanes = side === 0 ? [l[1], l[2], l[0]] : [l[2], l[0], l[1]]
    }
  }

  setPlunger(down: boolean) {
    if (down) {
      if (this.state === 'attract' || this.state === 'over') {
        this.newGame()
        return
      }
      this.plungerHeld = true
      return
    }
    if (!this.plungerHeld) return
    this.plungerHeld = false
    const inLane = this.balls.filter((b) => b.body.getPosition().x > 28.4 && b.body.getPosition().y > 43)
    for (const ball of inLane) {
      ball.body.setLinearVelocity(Vec2(0, -(30 + 34 * this.plungerCharge)))
      this.events.push('launch')
      if (this.state === 'plunger') {
        this.state = 'play'
        this.ballSave = 8
      }
    }
    this.plungerCharge = 0
  }

  nudge() {
    if (this.state !== 'play' || this.tilted) return
    for (const b of this.balls) b.body.applyLinearImpulse(Vec2((this.rng() - 0.5) * 3, -2.2), b.body.getWorldCenter(), true)
    this.nudges = [...this.nudges.filter((t) => this.time - t < 4), this.time]
    if (this.nudges.length >= 3) {
      this.tilted = true
      this.events.push('tilt')
      this.say('TILT', 99)
    } else if (this.nudges.length === 2) this.say('DANGER')
  }

  // ─── Simulation ───

  step(seconds: number) {
    this.acc = Math.min(this.acc + seconds, 0.1)
    while (this.acc >= DT) {
      this.acc -= DT
      this.tick()
    }
  }

  private tick() {
    this.time += DT
    if (this.plungerHeld) this.plungerCharge = Math.min(1, this.plungerCharge + DT * 1.1)
    if (this.ballSave > 0) this.ballSave -= DT
    for (let i = 0; i < 3; i++) this.bumperFlash[i] = Math.max(0, this.bumperFlash[i] - DT)
    for (let i = 0; i < 2; i++) this.slingFlash[i] = Math.max(0, this.slingFlash[i] - DT)
    if (this.message && (this.message.ttl -= DT) <= 0) this.message = null

    this.flipperJoints.forEach((joint, i) => {
      const f = FLIPPERS[i]
      const up = this.flipperInput[i] && !this.tilted && this.state !== 'attract' && this.state !== 'over'
      const towardsUp = Math.sign(f.up - f.rest)
      joint.setMotorSpeed((up ? towardsUp : -towardsUp) * FLIP_SPEED)
    })

    for (const ball of this.balls) {
      if (ball.hold > 0) {
        ball.hold -= DT
        ball.body.setPosition(Vec2(...SAUCER.c))
        ball.body.setLinearVelocity(Vec2(0, 0))
        if (ball.hold <= 0) {
          ball.body.setGravityScale(1)
          ball.body.setLinearVelocity(Vec2(-14 - this.rng() * 6, -18 - this.rng() * 6))
        }
      }
    }

    this.world.step(DT, 8, 3)
    this.handleContacts()

    // Ball search: nudge balls that come to rest anywhere except the plunger lane or saucer.
    for (const ball of this.balls) {
      const p = ball.body.getPosition()
      const inLane = p.x > 28.4 && p.y > 40
      const cradled = this.flipperInput.some(Boolean)
      if (ball.hold > 0 || inLane || cradled || ball.body.getLinearVelocity().length() > 0.4) ball.still = 0
      else if ((ball.still += DT) > 1.5) {
        ball.still = 0
        const dir = p.x < 14.7 ? 1 : -1
        ball.body.setLinearVelocity(Vec2(dir * (3 + this.rng() * 3), -6 - this.rng() * 4))
      }
    }

    for (const ball of [...this.balls]) {
      const p = ball.body.getPosition()
      if (p.y > DRAIN_Y || p.x < -2 || p.x > 34 || p.y < -4) this.drain(ball)
    }
  }

  private handleContacts() {
    const contacts = this.contacts
    this.contacts = []
    for (const [fa, fb] of contacts) {
      const ta = fa.getUserData() as Tag
      const tb = fb.getUserData() as Tag
      const ballFix = ta?.kind === 'ball' ? fa : tb?.kind === 'ball' ? fb : null
      const other = ballFix === fa ? tb : ta
      if (!ballFix || !other) continue
      const ball = this.balls.find((b) => b.body === ballFix.getBody())
      if (!ball) continue
      const body = ball.body
      const pos = body.getPosition()
      switch (other.kind) {
        case 'bumper': {
          const c = BUMPERS[other.i].c
          const n = Vec2(pos.x - c[0], pos.y - c[1])
          n.normalize()
          const v = body.getLinearVelocity()
          body.setLinearVelocity(Vec2(v.x * 0.3 + n.x * 24, v.y * 0.3 + n.y * 24))
          this.bumperFlash[other.i] = 0.15
          this.add(100)
          this.events.push('bumper')
          break
        }
        case 'sling': {
          if (!other.kick) break
          const s = SLINGSHOTS[other.i]
          const a = s.points[s.kickEdge]
          const b = s.points[(s.kickEdge + 1) % 3]
          // Outward normal (pointing towards the playfield centre).
          let nx = -(b[1] - a[1])
          let ny = b[0] - a[0]
          const len = Math.hypot(nx, ny)
          nx /= len
          ny /= len
          if (nx * (14.7 - a[0]) + ny * (30 - a[1]) < 0) {
            nx = -nx
            ny = -ny
          }
          const v = body.getLinearVelocity()
          body.setLinearVelocity(Vec2(v.x * 0.4 + nx * 20, v.y * 0.4 + ny * 20))
          this.slingFlash[other.i] = 0.12
          this.add(50)
          this.events.push('sling')
          break
        }
        case 'lane': {
          if (this.lanes[other.i]) break
          this.lanes = this.lanes.map((l, i) => l || i === other.i)
          this.add(500)
          this.events.push('lane')
          if (this.lanes.every(Boolean)) {
            this.lanes = [false, false, false]
            this.add(5000)
            this.say('BUG FIXED!')
            this.events.push('fixed')
            this.mission()
          }
          break
        }
        case 'target': {
          if (this.targets[other.i]) {
            this.add(100)
            break
          }
          this.targets = this.targets.map((t, i) => t || i === other.i)
          this.add(750)
          this.events.push('target')
          if (this.targets.every(Boolean)) this.say('READY TO DEPLOY')
          break
        }
        case 'saucer': {
          if (ball.hold > 0 || body.getLinearVelocity().length() > 30) break
          ball.hold = 1.3
          body.setGravityScale(0)
          this.events.push('saucer')
          if (this.targets.every(Boolean)) {
            this.targets = [false, false, false, false]
            this.mission()
            if (this.balls.length === 1) {
              this.add(25000)
              this.say('SHIP IT! MULTIBALL', 3)
              this.events.push('multiball')
              this.addBall(29.7, 30, 0, -48)
              this.addBall(29.7, 38, 0, -50)
              this.ballSave = Math.max(this.ballSave, 10)
            } else {
              this.add(50000)
              this.say('JACKPOT!', 3)
              this.events.push('promote')
            }
          } else {
            this.add(2500)
            this.say('DEPLOYED')
          }
          break
        }
        default:
          break
      }
    }
  }

  private mission() {
    this.missions++
    let rank = 0
    for (let i = 0; i < RANK_AT.length; i++) if (this.missions >= RANK_AT[i]) rank = i
    if (rank > this.rank) {
      this.rank = rank
      this.score += 10000 * rank
      this.say(`PROMOTED: ${RANKS[rank]}`, 3)
      this.events.push('promote')
    }
  }

  private drain(ball: Ball) {
    this.removeBall(ball)
    if (this.state !== 'play') {
      // A ball fell out while still in the plunger lane (shouldn't happen) — re-serve.
      if (!this.balls.length && this.state === 'plunger') this.serve()
      return
    }
    if (this.balls.length) return
    if (this.ballSave > 0 && !this.tilted) {
      this.say('BALL SAVED')
      this.events.push('save')
      // Re-launch automatically from the plunger lane.
      this.addBall(29.7, 42, 0, -52)
      return
    }
    this.events.push('drain')
    if (!this.tilted) {
      const bonus = this.targets.filter(Boolean).length * 500 + this.lanes.filter(Boolean).length * 250
      this.score += bonus
    }
    this.ballNo++
    if (this.ballNo > this.ballsPerGame) {
      this.state = 'over'
      this.tilted = false
      this.say('GAME OVER', 99)
      this.events.push('gameover')
      return
    }
    this.say(`BALL ${this.ballNo}`)
    this.serve()
  }

  /** Flipper geometry for rendering: pivot, angle. */
  flipperPose(i: number): { x: number; y: number; angle: number } {
    const b = this.flippers[i]
    const p = b.getPosition()
    return { x: p.x, y: p.y, angle: b.getAngle() }
  }

  drainEvents(): SimEvent[] {
    const out = this.events
    this.events = []
    return out
  }
}
