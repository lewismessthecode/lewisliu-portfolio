import { dressAfterHours, RECOVERY_POSITION } from './after-hours'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const flag = new Path2D('M45 5c12-4 20 0 32 5l-9 28c-12-5-21-9-33-5z M82 12c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z M33 39c12-3 21 1 33 6l-9 28c-12-5-21-9-33-6z M71 47c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z')
function bootTexture() {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 1104
  const g = c.getContext('2d')!
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = false
  const colors = ['#e54220', '#70ac28', '#226ab6', '#edbe29']
  const paint = (progress?: number) => {
    g.setTransform(1.5, 0, 0, 1.5, 0, 0)
    const paper = g.createLinearGradient(0, 0, 890, 660)
    paper.addColorStop(0, '#eeeeed'); paper.addColorStop(.47, '#f8f9fa'); paper.addColorStop(1, '#d9e0e6')
    g.fillStyle = paper; g.fillRect(0, 0, 1024, 736)
    g.save(); g.translate(114, 195); g.scale(1.72, 1.72)
    g.fillStyle = '#263849'; g.fill(flag)
    const paths = ['M45 5c12-4 20 0 32 5l-9 28c-12-5-21-9-33-5z','M82 12c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z','M33 39c12-3 21 1 33 6l-9 28c-12-5-21-9-33-6z','M71 47c12 5 22 6 35 2l-9 28c-13 4-23 3-35-2z']
    paths.forEach((p, i) => {g.fillStyle = colors[i]; g.fill(new Path2D(p))})
    g.fillStyle = '#283d57'; for (let i = 0; i < 9; i++) g.fillRect(9 + (i % 3) * 10 - Math.floor(i / 3) * 4, 16 + Math.floor(i / 3) * 21 - (i % 3) * 4, 7, 8)
    g.restore()
    g.font = 'bold 103px Arial'; g.fillStyle = '#19242c'; g.fillText('Lewis', 330, 284)
    g.fillStyle = '#1b477f'; g.fillText('2000', 637, 284)
    g.font = '67px Arial'; g.fillStyle = '#172430'; g.fillText('Professional', 334, 349)
    g.font = '25px Arial'; g.fillStyle = '#43566a'; g.fillText('Built on 1997 Technology', 338, 401)
    const band = g.createLinearGradient(0,0,1024,0); band.addColorStop(0,'#182c5d'); band.addColorStop(.58,'#4386bb'); band.addColorStop(1,'#b6d0e4')
    g.fillStyle = band; g.fillRect(0,502,1024,34)
    g.fillStyle = '#121822'; g.fillRect(0,536,1024,200)
    g.strokeStyle = '#8298af'; g.lineWidth = 2; g.strokeRect(258, 592, 508, 25)
    const count = progress !== undefined ? Math.max(4, Math.round(24 * progress)) : 5
    g.fillStyle = '#61a0d4'; for (let i = 0; i < count; i++) g.fillRect(262 + i * 21,596,17,17)
    const touchStart = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth <= 768)
    g.fillStyle = '#dbe2eb'; g.font = '28px Arial'; g.textAlign = 'center'; g.fillText(progress !== undefined ? 'Starting up…' : (touchStart ? 'Tap to start' : 'Press Enter ↵'),512,659); g.textAlign = 'left'
    const glass = g.createRadialGradient(468,300,194,510,368,601); glass.addColorStop(0,'transparent'); glass.addColorStop(1,'#111c27a8')
    g.fillStyle = glass; g.fillRect(0,0,1024,736)
    g.fillStyle = '#23304412'; for (let y = 0; y < 736; y += 4) g.fillRect(0,y,1024,1)
    map.needsUpdate = true
  }
  paint()
  return { map, paint }
}

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#997356'; g.fillRect(0, 0, c.width, c.height)
  let s = 3217
  const rng = () => ((s = Math.imul(s, 16807) >>> 0) / 4294967296)
  for (let i = 0; i < 1800; i++) {
    const x = rng() * 1024, y = rng() * 512, span = 25 + rng() * 920
    g.strokeStyle = rng() > .51 ? `rgba(49,22,12,${rng() * .095})` : `rgba(245,209,167,${rng() * .10})`
    const dip = rng() * 4; g.lineWidth = .4 + rng() * 2
    g.beginPath(); g.moveTo(x - span / 2, y); g.bezierCurveTo(x, y + dip, x + span / 3, y - dip, x + span / 2, y); g.stroke()
  }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8
  return map
}

type Hit = { node: T.Object3D; kind: 'key' | 'mouse' | 'power' | 'screen' | 'globe'; value: string; pressed: boolean; amount: number }
export async function mountRoom(canvas: HTMLCanvasElement, events: { signal: AbortSignal; enter: () => void; sound: (kind: 'key' | 'mouse' | 'power', label?: string) => void; lost: () => void }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false })
  const world = new T.Scene()
  world.background = new T.Color('#3e332d'); world.fog = new T.FogExp2('#41352c', .012)
  const camera = new T.PerspectiveCamera(27.35, 1, .045, 190)
  const original = new T.Vector3(-4.35, 7.35, 14.1)
  const target = new T.Vector3(-.27, 1.46, .28)
  const centerGlass = new T.Vector3(-1.31, 2.03, 1.17)
  const originOrbit = new T.Spherical().setFromVector3(original.clone().sub(target))
  const controls: Hit[] = []
  const hits: T.Object3D[] = []
  const hitMap = new Map<T.Object3D, Hit>()
  const cleanups: (() => void)[] = []
  const listen = <K extends keyof HTMLElementEventMap>(name: K, listener: (event: HTMLElementEventMap[K]) => void) => {
    canvas.addEventListener(name, listener); cleanups.push(() => canvas.removeEventListener(name, listener))
  }
  let frame = 0, disposed = false
  let model: T.Object3D | undefined
  const disposeModel = (root: T.Object3D) => root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    obj.geometry.dispose(); (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose())
  })
  const dispose = () => {
    if (disposed) return
    disposed = true; cancelAnimationFrame(frame); cleanups.splice(0).forEach(fn => fn())
    disposeModel(world); renderer.dispose()
  }
  events.signal.addEventListener('abort', dispose, { once: true })
  cleanups.push(() => events.signal.removeEventListener('abort', dispose))
  try {
    model = (await new GLTFLoader().loadAsync('/entry/retro-room.glb')).scene
    if (disposed || events.signal.aborted) { disposeModel(model); return }
  } catch (err) { dispose(); throw err }
  world.add(model)
  const envGen = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = envGen.fromScene(room, .025, .1, 100)
  room.dispose(); envGen.dispose(); world.environment = env.texture; world.environmentIntensity = .36
  cleanups.push(() => env.dispose())
  const boot = bootTexture(), wood = woodTexture()
  cleanups.push(() => {boot.map.dispose(); wood.dispose()})
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true
  const ambient = new T.HemisphereLight('#e0d3bf', '#826044', .62); world.add(ambient)
  const crtBounce = new T.PointLight('#a9c3ff',1.1,4,2); crtBounce.position.set(-1.24,1.61,1.66); world.add(crtBounce)
  const light = new T.DirectionalLight('#ffdec0', 1.72)
  light.position.set(-5, 9, 6); light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, {left:-7,right:7,top:7,bottom:-7,near:.4,far:26})
  light.shadow.normalBias = .022; light.shadow.bias = -.00034; light.shadow.radius = 3
  world.add(light)
  const rim = new T.DirectionalLight('#b7c8ea', .72); rim.position.set(4,6,-5); world.add(rim)
  const floor = new T.Mesh(new T.PlaneGeometry(250,250), new T.MeshStandardMaterial({ color:'#22221f', roughness:.95 }))
  floor.rotation.x = -Math.PI * .5; floor.position.y = -1.93; // The floor is not a receiver for the desktop light. No hardware silhouettes below the slab.
  floor.receiveShadow = false; world.add(floor)
  // Soft contact shadows supplement the realtime directional shadow at the feet.
  const stamp = document.createElement('canvas'); stamp.width = stamp.height = 128
  const pen = stamp.getContext('2d')!
  const falloff = pen.createRadialGradient(64,64,3,64,64,63)
  falloff.addColorStop(0,'#1d140ddd'); falloff.addColorStop(.4,'#1d140d7a'); falloff.addColorStop(1,'#1d140d00')
  pen.fillStyle = falloff; pen.fillRect(0,0,128,128)
  const shadeMap = new T.CanvasTexture(stamp); shadeMap.colorSpace = T.SRGBColorSpace
  cleanups.push(() => shadeMap.dispose())
  for (const [x,z,w,h,opacity] of [[-3.75,1.65,.95,.82,.74],[4.23,-.80,1.15,1.19,.72],[RECOVERY_POSITION.x,RECOVERY_POSITION.z,1.27,1.13,.54],[-4.51,1.93,.66,.65,.68],[5.23,.79,2.37,2.04,.52],[-1.31,-.12,3.7,3.2,.88],[1.56,-.25,2.5,3.65,.8],[-.65,2.56,5.2,2.1,.65],[2.48,2.29,1.24,1.65,.58]]) {
    const contact = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
    contact.rotation.x = -Math.PI / 2; contact.position.set(x,.006,z); world.add(contact)
  }
  const { earth, root: dressing, dispose: disposeDressing } = dressAfterHours(world, () => { renderer.shadowMap.needsUpdate = true; invalidate() })
  cleanups.push(disposeDressing)
  const globeHit: Hit = {node:earth,kind:'globe',value:'',pressed:false,amount:0}
  hits.push(earth); hitMap.set(earth,globeHit)
  const globeOccluders: T.Mesh[] = []
  dressing.traverse(obj => { if (obj instanceof T.Mesh && obj !== earth) globeOccluders.push(obj) })
  const screenMat = new T.MeshPhysicalMaterial({ color:'#dce4e9', map:boot.map, emissive:'#ffffff', emissiveMap:boot.map, emissiveIntensity:.38, roughness:.44, clearcoat:.18, clearcoatRoughness:.25, metalness:0, side:T.DoubleSide })
  model.traverse(obj => {
    if (obj.userData.control) controls.push({node:obj,kind:obj.userData.control,value:obj.userData.value,pressed:false,amount:0})
    if (!(obj instanceof T.Mesh)) return
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material
    if (mat.name === 'Smoked oak desktop') { mat.map = wood; mat.color.set('#bbae9b'); mat.roughness = .57 }
    globeOccluders.push(obj)
    obj.receiveShadow = mat.name !== 'Pad printed charcoal' && !obj.name.startsWith('Desk lower')
    if (!obj.name.startsWith('Desk') && !obj.name.startsWith('Legend')) obj.castShadow = true
    // The screen texture is on the actual curved glass UVs; the dark plastic lip occludes it normally.
    if (obj.userData.control === 'screen') { obj.material = screenMat; mat.dispose() }
  })
  for (const control of controls) control.node.traverse(part => { if (part instanceof T.Mesh) {hits.push(part); hitMap.set(part, control)} })

  let yaw = 0, pitch = 0, yawGoal = 0, pitchGoal = 0, hoverX = 0, hoverY = 0
  let last = 0, clock = 0, bootAt = -1, drawnTicks = -1, spin = 0
  const spherical = new T.Spherical(), cast = new T.Raycaster(), ndc = new T.Vector2(), look = new T.Vector3()
  const from = new T.Vector3(), fromLook = new T.Vector3(), pathPoint = new T.Vector3()
  const approach = centerGlass.clone().add(new T.Vector3(-.14, .29, 6.6))
  const arrive = centerGlass.clone().add(new T.Vector3(0, 0, 2.65))
  const root = canvas.parentElement!
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean; globeAngle: number; hit?: Hit } | undefined
  const settle = (value: number, goal: number, dt: number, speed: number) => value + (goal - value) * (1 - Math.exp(-dt * speed))
  const sample = (e: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect()
    ndc.set((e.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (e.clientY - bounds.top) / bounds.height * 2)
  }
  const pick = () => {
    cast.setFromCamera(ndc, camera)
    const hit = cast.intersectObjects(hits, false)[0]
    if (hit?.object === earth && cast.intersectObjects(globeOccluders, false).some(o => o.distance < hit.distance)) return
    return hit ? hitMap.get(hit.object) : undefined
  }
  const moveCamera = () => {
    // Fit the whole desk on portrait screens, not just the monitor and tower.
    const fit = Math.max(1, 1 + (1.15 - camera.aspect) * 1.06, 1.19 / Math.max(camera.aspect, .32))
    spherical.set(originOrbit.radius * fit, originOrbit.phi + pitch, originOrbit.theta + yaw)
    camera.position.setFromSpherical(spherical).add(target); look.copy(target); camera.lookAt(look)
  }
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight
    if (!w || !h || disposed) return
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w * h > 2000000 ? 1.45 : 2))
    renderer.setSize(w,h,false); camera.aspect = w/h; camera.updateProjectionMatrix()
    if (bootAt < 0) moveCamera()
    invalidate()
  }
  const obs = new ResizeObserver(resize); obs.observe(root); cleanups.push(() => obs.disconnect())
  function invalidate() { if (!frame && !disposed) frame = requestAnimationFrame(draw) }
  function draw(now: number) {
    frame = 0
    const dt = Math.min(.045, Math.max(.01, (now - last) / 1000)); last = now; clock = now
    let more = false
    if (bootAt >= 0) {
      const p = T.MathUtils.clamp((now - bootAt) / 1120,0,1)
      const ease = p*p*(3-2*p)
      camera.position.copy(from).lerp(approach,ease)
      pathPoint.copy(approach).lerp(arrive,ease)
      camera.position.lerp(pathPoint,ease)
      look.copy(fromLook).lerp(centerGlass,ease); camera.lookAt(look)
      const tick = Math.round(p * 24); if (tick !== drawnTicks) { drawnTicks = tick; boot.paint(p) }
      more = p < 1
    } else {
      yaw = settle(yaw,yawGoal+hoverX,dt,10); pitch = settle(pitch,pitchGoal+hoverY,dt,10)
      moveCamera()
      more = Math.abs(yaw-(yawGoal+hoverX)) + Math.abs(pitch-(pitchGoal+hoverY)) > .0006
    }
    for (const c of controls) {
      if (c.kind === 'screen') continue
      const depth = c.kind === 'key' ? .057 : .016
      c.amount = settle(c.amount,c.pressed ? depth : 0,dt,c.pressed ? 34 : 19)
      if (c.kind === 'power') c.node.position.z = -c.amount
      else c.node.position.y = -c.amount
      more ||= Math.abs(c.amount-(c.pressed ? depth : 0)) > .0005
    }
    if (bootAt < 0 && Math.abs(spin) > .025) {
      earth.rotation.y += spin * dt
      spin *= Math.exp(-dt * 2.2)
      more = true
    }
    renderer.render(world,camera)
    if (more) invalidate()
  }
  const release = (pointer?: number) => {
    if (drag?.hit) drag.hit.pressed = false
    drag = undefined; delete canvas.dataset.dragging
    if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    invalidate()
  }
  listen('pointerdown', e => {
    if (bootAt >= 0 || drag || (e.button !== 0 && e.button !== 2)) return
    sample(e); const hit = pick()
    if (e.button === 2 && hit?.kind !== 'mouse') return
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,yaw:yawGoal,pitch:pitchGoal,moved:false,globeAngle:earth.rotation.y,hit}
    canvas.setPointerCapture(e.pointerId)
    if (hit?.kind === 'globe') spin = 0
    else if (hit && hit.kind !== 'screen') {hit.pressed = true; events.sound(hit.kind, hit.value)}
    invalidate()
  })
  listen('pointermove', e => {
    if (bootAt >= 0) return
    sample(e)
    if (!drag) {
      canvas.dataset.over = pick()?.kind ?? ''
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && e.pointerType === 'mouse') { hoverX = -.058 * ndc.x; hoverY = .038 * ndc.y }
    } else if (drag.id === e.pointerId) {
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y
      if (Math.abs(dx)+Math.abs(dy)>7) drag.moved = true
      if (drag.moved) {
        if (drag.hit) drag.hit.pressed = false
        hoverX = hoverY = 0; canvas.dataset.dragging = 'true'
        const unit = Math.min(canvas.clientWidth,canvas.clientHeight)
        if (drag.hit?.kind === 'globe') {
          earth.rotation.y = drag.globeAngle + dx / 48
          invalidate()
          return
        }
        yawGoal = T.MathUtils.clamp(drag.yaw-dx/unit*2.45,-.82,1.11)
        pitchGoal = T.MathUtils.clamp(drag.pitch-dy/unit*1.45,-.30,.22)
      }
    }
    invalidate()
  })
  listen('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return
    const hit = drag.moved ? undefined : drag.hit
    release(e.pointerId)
    if (hit?.kind === 'globe') spinGlobe()
    if (hit && (hit.kind === 'screen' || hit.kind === 'power' || hit.kind === 'key' && hit.value === 'Enter')) events.enter()
  })
  listen('pointercancel', e => release(e.pointerId))
  listen('lostpointercapture', e => {if (drag?.id === e.pointerId) release()})
  listen('pointerleave', () => {hoverX=hoverY=0; invalidate()})
  listen('contextmenu', e => e.preventDefault())
  const lost = () => { dispose(); events.lost() }; canvas.addEventListener('webglcontextlost',lost); cleanups.push(() => canvas.removeEventListener('webglcontextlost',lost))
  resize(); cancelAnimationFrame(frame); draw(performance.now())
  function spinGlobe() { if (bootAt < 0) { spin = 5.1; invalidate() } }
  return {
    dispose,
    spinGlobe,
    reset() { yawGoal=pitchGoal=hoverX=hoverY=0; invalidate() },
    boot() { if (bootAt < 0) {bootAt=Math.max(clock,performance.now()); from.copy(camera.position); fromLook.copy(look); release(); invalidate()} },
    key(label: string) { const c = controls.find(v => v.kind === 'key' && v.value === label); if (!c || bootAt >= 0) return; c.amount=.046; invalidate() },
  }
}
