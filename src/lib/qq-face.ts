/** The classic QQ 2008 default face set (105 animated 24×24 gifs in /qq/face/{index}.gif). */
export const QQ_FACES = [
  '微笑', '撇嘴', '色', '发呆', '得意', '流泪', '害羞', '闭嘴', '睡', '大哭', '尴尬', '发怒', '调皮', '呲牙', '惊讶',
  '难过', '酷', '冷汗', '抓狂', '吐', '偷笑', '可爱', '白眼', '傲慢', '饥饿', '困', '惊恐', '流汗', '憨笑', '大兵',
  '奋斗', '咒骂', '疑问', '嘘', '晕', '折磨', '衰', '骷髅', '敲打', '再见', '擦汗', '抠鼻', '鼓掌', '糗大了', '坏笑',
  '左哼哼', '右哼哼', '哈欠', '鄙视', '委屈', '快哭了', '阴险', '亲亲', '吓', '可怜', '菜刀', '西瓜', '啤酒', '篮球', '乒乓',
  '咖啡', '饭', '猪头', '玫瑰', '凋谢', '示爱', '爱心', '心碎', '蛋糕', '闪电', '炸弹', '刀', '足球', '瓢虫', '便便',
  '月亮', '太阳', '礼物', '拥抱', '强', '弱', '握手', '胜利', '抱拳', '勾引', '拳头', '差劲', '爱你', 'NO', 'OK',
  '爱情', '飞吻', '跳跳', '发抖', '怄火', '转圈', '磕头', '回头', '跳绳', '挥手', '激动', '街舞', '献吻', '左太极', '右太极',
] as const

export type FaceName = (typeof QQ_FACES)[number]

export const faceSrc = (index: number) => `/qq/face/${index}.gif`

const BY_NAME = new Map<string, number>(QQ_FACES.map((name, i) => [name, i]))

/** Find a face by `/微笑`, `[微笑]` or a bare name. */
export function faceIndex(token: string): number | undefined {
  const name = token.replace(/^[/[]/, '').replace(/\]$/, '')
  return BY_NAME.get(name)
}

/** Split text into plain runs and face tokens (`/微笑`, `[微笑]`). */
export function splitFaces(text: string): Array<{ text: string } | { face: number }> {
  const out: Array<{ text: string } | { face: number }> = []
  const re = /\[([^[\]]{1,4})\]|\/([一-龥A-Za-z]{1,4})/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const idx = faceIndex(m[0])
    if (idx === undefined) continue
    if (m.index > last) out.push({ text: text.slice(last, m.index) })
    out.push({ face: idx })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}
