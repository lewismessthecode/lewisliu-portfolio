import * as T from 'three'
import { cashInk } from './desk-art'

export const RECOVERY_POSITION = { x: -4.44, z: -.47 }

/** Live room dressing. The original PC meshes and their controls are left alone. */
export function dressAfterHours(scene: T.Scene, onLoad: () => void) {
  const root = new T.Group()
  root.name = 'After hours desk dressing'
  scene.add(root)
  const maps: T.Texture[] = []
  let disposed = false
  const mat = (color: string, roughness = .58, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const wood = mat('#493429'), metal = mat('#916333', .34, .43), paper = mat('#d9c181'), ceramic = mat('#c9b6a3', .27)
  const plastic = mat('#627e9a', .38), coffee = mat('#2f180d', .49)
  const mesh = (g: T.BufferGeometry, m: T.Material | T.Material[], x: number, y: number, z: number, parent = root) => {
    const o = new T.Mesh(g, m); o.position.set(x,y,z); parent.add(o); return o
  }
  const art = (w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    paint(c.getContext('2d')!)
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; maps.push(map)
    return new T.MeshStandardMaterial({ map, roughness: .85 })
  }
  const photo = (file: string, pixel = false) => {
    const map = new T.TextureLoader().load(`/entry/props/${file}`, () => { if (!disposed) onLoad() })
    map.colorSpace = T.SRGBColorSpace
    if (pixel) map.magFilter = T.NearestFilter
    else map.anisotropy = 8
    maps.push(map)
    return new T.MeshStandardMaterial({ map, roughness: .85 })
  }
  const group = (x: number, y: number, z: number, twist = 0) => {
    const g = new T.Group(); g.position.set(x,y,z); g.rotation.y = twist; root.add(g); return g
  }
  const horizontal = (w: number, h: number, m: T.Material, y: number, g: T.Group) => {
    const o = mesh(new T.PlaneGeometry(w,h), m, 0,y,0,g); o.rotation.x = -Math.PI/2
  }
  // Put the wall behind the whole working volume so it doesn't intersect the orbit.
  mesh(new T.BoxGeometry(70,18,.25), mat('#66534a'),0,5,-7)
  // Hang a real shadow-box-sized frame behind the PC; a rightward orbit clears the tower.
  const frame = group(5.15, 1.75, -6.76)
  const frameW = 3.73, frameH = 4.56, rail = .105
  mesh(new T.BoxGeometry(frameW,frameH,.11),wood,0,0,0,frame)
  for (const side of [-1,1]) {
    mesh(new T.BoxGeometry(rail,frameH,.15),wood,side*(frameW-rail)/2,0,.08,frame)
    mesh(new T.BoxGeometry(frameW-2*rail,rail,.15),wood,0,side*(frameH-rail)/2,.08,frame)
  }
  mesh(new T.PlaneGeometry(frameW-2*rail,frameH-2*rail),photo('anthony-15.png', true),0,0,.057,frame)
  const cup = group(-3.75,0,1.65,-.48)
  mesh(new T.LatheGeometry([[.02,.03],[.25,.03],[.29,.07],[.325,.48],[.322,.51],[.29,.51],[.284,.46],[.248,.10],[.02,.10]].map(([x,y])=>new T.Vector2(x,y)),48),ceramic,0,0,0,cup)
  mesh(new T.TorusGeometry(.18,.052,14,34),ceramic,.34,.265,0,cup)
  mesh(new T.CylinderGeometry(.285,.285,.007,44),coffee,0,.401,0,cup)
  // The jewel case rests directly on the desktop; only its compass angle is rotated.
  const disc = group(RECOVERY_POSITION.x,0,RECOVERY_POSITION.z,-.21)
  mesh(new T.BoxGeometry(1.11,.058,1.02),plastic,0,.029,0,disc)
  const coverMaterial = photo('recovery.jpg', true)
  // Shade the original cover at a 72×72 UV grid; the source thumbnail stays untouched.
  coverMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', T.ShaderChunk.map_fragment.replace('map, vMapUv', 'map, (floor(vMapUv * 72.0) + 0.5) / 72.0'))
  }
  mesh(new T.PlaneGeometry(.97,.97), coverMaterial, .031,.059,0,disc).rotation.x = -Math.PI/2
  mesh(new T.BoxGeometry(.085,.059,1.02),mat('#31373c',.30),-.515,.0295,0,disc)
  const note = group(-3.05,0,.89,-.18)
  mesh(new T.BoxGeometry(.67,.022,.55),paper,0,.014,0,note)
  horizontal(.67,.55,art(288,236,c=>{
    c.fillStyle='#e5ca81'; c.fillRect(0,0,288,236)
    c.fillStyle='#d3b96e'; c.fillRect(0,0,288,24)
    c.fillStyle='#493531'; c.font='600 58px "Kaiti SC", "STKaiti", "PingFang SC", serif'
    c.textAlign='center'; c.fillText('记得存档',144,132,252)
    c.strokeStyle='#8a5e45'; c.lineWidth=3; c.beginPath(); c.moveTo(47,153); c.quadraticCurveTo(128,139,230,150); c.stroke()
  }),.026,note)
  const globe=group(4.23,0,-.80,.23)
  globe.scale.setScalar(1.37)
  mesh(new T.CylinderGeometry(.29,.34,.09,32),wood,0,.06,0,globe)
  mesh(new T.CylinderGeometry(.042,.095,.27,22),metal,0,.19,0,globe)
  mesh(new T.TorusGeometry(.53,.024,12,52),metal,0,.81,0,globe).rotation.z=.27
  const earth = mesh(new T.SphereGeometry(.473,40,28),art(640,320,c=>{
    c.fillStyle='#45646e';c.fillRect(0,0,640,320)
    c.strokeStyle='#9ba7a0';c.globalAlpha=.55;for(let i=20;i<640;i+=44)c.strokeRect(i,0,1,320);for(let i=30;i<320;i+=36)c.strokeRect(0,i,640,1);c.globalAlpha=1
    c.fillStyle='#bc9e60';for(const p of ['M58 74L123 42 210 65 187 101 148 113 134 141 91 122Z','M153 135L198 149 205 188 181 247 150 205Z','M300 70L409 46 530 68 588 104 530 141 491 119 460 152 406 119 360 124Z','M326 117L380 122 395 162 363 222 321 197 302 155Z','M508 204L555 181 600 211 580 240 531 230Z'])c.fill(new Path2D(p))
  }),0,.81,0,globe)
  const ball=group(-4.51,0,1.93,.23), r=.235
  const red=mat('#b32a20',.29), white=mat('#e8e1d2',.31), rubber=mat('#211f20',.59)
  mesh(new T.SphereGeometry(r,32,16,0,Math.PI*2,0,Math.PI/2),red,0,r+.012,0,ball)
  mesh(new T.SphereGeometry(r,32,16,0,Math.PI*2,Math.PI/2,Math.PI/2),white,0,r-.006,0,ball)
  mesh(new T.CylinderGeometry(r+.002,r+.002,.026,32),rubber,0,r+.004,0,ball)
  mesh(new T.CylinderGeometry(.081,.081,.022,24),rubber,0,r,.226,ball).rotation.x=Math.PI/2
  mesh(new T.CylinderGeometry(.054,.054,.027,24),white,0,r,.239,ball).rotation.x=Math.PI/2
  const yuanFace = art(624,266,cashInk)
  const usdFace = photo('usd-100.webp')
  const paperEdges = (base: string, dark: string, light: string) => art(512,96,c => {
    c.fillStyle = base; c.fillRect(0,0,512,96)
    for (let i = 0; i < 96; i += 2) {
      c.fillStyle = i % 8 === 0 ? dark : i % 6 === 0 ? light : base
      c.fillRect(0,i,512,1)
    }
  })
  const strap = mat('#cabfa6', .9)
  const cashStack = (face: T.Material, edges: T.Material, width: number, depth: number, poses: number[][]) => {
    const height = .09
    for (const [x, layer, z, angle] of poses) {
      const bundle = group(x,layer*(height+.004),z,angle)
      mesh(new T.BoxGeometry(width,height,depth),[edges,edges,face,edges,edges,edges],0,height/2,0,bundle)
      mesh(new T.BoxGeometry(.135,height+.004,depth+.008),strap,-.245,height/2,0,bundle)
    }
  }
  cashStack(yuanFace,paperEdges('#c39c8b','#916c5d','#deba9e'),1.06,.48,
    [[5.34,0,1.52,.21],[5.94,0,.82,-.30],[5.33,1,1.52,.16]])
  cashStack(usdFace,paperEdges('#b9b5a0','#858777','#dcd3b8'),1.08,.46,
    [[4.35,0,.57,-.28],[5.05,0,-.13,.15],[4.37,1,.56,-.23]])
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=o.parent!==root || o.geometry.type!=='BoxGeometry';o.receiveShadow=true}})
  return { earth, root, dispose: () => { disposed = true; maps.forEach(x=>x.dispose()) } }
}
