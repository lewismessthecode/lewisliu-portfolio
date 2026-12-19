/** A stylized red 100-yuan prop; custom illustration, not a banknote scan. */
export function cashInk(c: CanvasRenderingContext2D) {
  c.fillStyle = '#efd0c1'; c.fillRect(0,0,624,266)
  c.fillStyle = '#e3a7a1'; c.fillRect(132,17,466,232)
  c.strokeStyle = '#9c4849'; c.lineWidth = 2
  c.strokeRect(7,7,610,252); c.strokeRect(13,13,598,240)
  for(let i=0;i<21;i++) {
    c.beginPath(); c.ellipse(285,148,85+i*2,46+i*1.6,-.2,0,Math.PI*2); c.stroke()
  }
  const shade = c.createLinearGradient(384,0,610,0)
  shade.addColorStop(0,'#b95151'); shade.addColorStop(1,'#c87c77')
  c.fillStyle = shade; c.beginPath(); c.ellipse(482,141,77,94,0,0,Math.PI*2); c.fill()
  c.fillStyle = '#8d4142'
  c.fill(new Path2D('M410 205Q421 188 451 180L461 164Q441 151 443 139L432 131L441 120Q433 85 471 79Q506 74 522 101Q538 127 519 162L512 179Q537 188 554 214L492 228Z'))
  c.font = 'bold 62px Georgia'; c.fillText('100',26,115)
  c.font = 'bold 42px Georgia'; c.fillText('100',503,241)
  c.font = '600 24px "PingFang SC", sans-serif'; c.fillText('壹佰圆',174,62)
  c.font = 'bold 17px monospace'; c.fillText('LS 00200018',27,232)
}
