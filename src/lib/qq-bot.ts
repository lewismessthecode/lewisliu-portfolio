export type QQBuddyId = 'xingkong' | 'mulan' | 'prince' | 'juejiang' | 'ruoshui' | 'fairy' | 'classgroup'
export type QQBuddyStatus = '在线' | 'Q我吧' | '离开' | '忙碌' | '群聊'

export type QQBuddy = {
  readonly id: QQBuddyId
  readonly name: string
  readonly qqNumber: string
  readonly group: 'friends' | 'groups'
  readonly avatar: string
  readonly status: QQBuddyStatus
  readonly statusLabel: string
  readonly signature: string
  readonly activeDays: number
  readonly location: string
  readonly showGif: '/qq/img/im/show1.gif' | '/qq/img/im/show3.gif'
}

export type QQMessageFontStyle = {
  readonly fontSize: 12 | 14 | 16
  readonly bold: boolean
  readonly color: string
}

export type QQHistoryEntry = {
  readonly id: string
  readonly sender: 'them' | 'me' | 'system'
  readonly author: string
  readonly time: string
  readonly text: string
  readonly fontStyle?: QQMessageFontStyle
}

export interface QQBuddyDialogueMemory {
  readonly turnCount: number
  readonly greeted: boolean
  readonly nudgeCount: number
  readonly usedTemplateIds: readonly string[]
  readonly lastTopic: string | null
}

export interface QQPlannedMessage {
  readonly author: string
  readonly text: string
  readonly readDelayMs: number
  readonly typingDurationMs: number
  readonly isAutoReply?: boolean
}

export interface QQReplyPlan {
  readonly messages: readonly QQPlannedMessage[]
  readonly topic: string
  readonly usedTemplateId?: string
}

export const INITIAL_BUDDY_MEMORY: QQBuddyDialogueMemory = {
  turnCount: 0,
  greeted: false,
  nudgeCount: 0,
  usedTemplateIds: [],
  lastTopic: null,
}

export const QQ_BUDDIES: readonly QQBuddy[] = [
  {
    id: 'xingkong',
    name: '星空女神',
    qqNumber: '826410912',
    group: 'friends',
    avatar: '/qq/img/avatar/1.png',
    status: 'Q我吧',
    statusLabel: 'Q我吧',
    signature: '(人是不能闲的，一闲就胡思乱想…)',
    activeDays: 1517,
    location: '深圳',
    showGif: '/qq/img/im/show1.gif',
  },
  {
    id: 'mulan',
    name: '木兰的少女心',
    qqNumber: '519304821',
    group: 'friends',
    avatar: '/qq/img/avatar/2.png',
    status: '在线',
    statusLabel: '在线',
    signature: '(ωo呎煤丕怯，ωo只是太在乎…)',
    activeDays: 572,
    location: '广州',
    showGif: '/qq/img/im/show1.gif',
  },
  {
    id: 'prince',
    name: '冷酷王子',
    qqNumber: '309481725',
    group: 'friends',
    avatar: '/qq/img/avatar/20.png',
    status: '离开',
    statusLabel: '离开',
    signature: '(如果青春再来一次，我还会遇见你)',
    activeDays: 1221,
    location: '上海',
    showGif: '/qq/img/im/show3.gif',
  },
  {
    id: 'juejiang',
    name: '╭倔强ζ女孩╮',
    qqNumber: '742918304',
    group: 'friends',
    avatar: '/qq/img/avatar/30.png',
    status: '忙碌',
    statusLabel: '忙碌',
    signature: '(笑看红尘落尽，心依旧淡然★)',
    activeDays: 60,
    location: '北京',
    showGif: '/qq/img/im/show1.gif',
  },
  {
    id: 'ruoshui',
    name: '上善若水',
    qqNumber: '618293047',
    group: 'friends',
    avatar: '/qq/img/avatar/50.png',
    status: '在线',
    statusLabel: '在线',
    signature: '(徐谁亚，凭什嚒管我___!)',
    activeDays: 396,
    location: '成都',
    showGif: '/qq/img/im/show3.gif',
  },
  {
    id: 'fairy',
    name: '温柔小仙女',
    qqNumber: '901283746',
    group: 'friends',
    avatar: '/qq/img/avatar/10.png',
    status: '在线',
    statusLabel: '在线',
    signature: '(因为泪在流，情未断…)',
    activeDays: 525,
    location: '杭州',
    showGif: '/qq/img/im/show1.gif',
  },
  {
    id: 'classgroup',
    name: '☆90后回忆杀☆群',
    qqNumber: '66882008',
    group: 'groups',
    avatar: '/qq/img/avatar/10.png',
    status: '群聊',
    statusLabel: '28人在线',
    signature: '欢迎互踩空间留言板，记得给牧场喂草！',
    activeDays: 4352,
    location: '深圳',
    showGif: '/qq/img/im/show1.gif',
  },
] as const

export const QQ_INITIAL_HISTORY: Record<QQBuddyId, readonly QQHistoryEntry[]> = {
  xingkong: [
    { id: 'xk-1', sender: 'them', author: '星空女神', time: '20:14:09', text: '哈喽~ 刚才去你空间踩了留言板，记得回踩呀 /微笑' },
    { id: 'xk-2', sender: 'me', author: 'Lewis', time: '20:14:42', text: '马上回踩！你空间背景音乐换《素颜》啦？' },
    { id: 'xk-3', sender: 'them', author: '星空女神', time: '20:15:18', text: '对呀！千千静听单曲循环一晚上了 /咖啡 对了你农场菜熟了没，我等会去偷菜哈哈哈 /偷笑' },
  ],
  mulan: [
    { id: 'ml-1', sender: 'them', author: '木兰的少女心', time: '19:42:11', text: '在嘛在嘛？帮我看下这套新换的 QQ 秀好看不 /爱心' },
    { id: 'ml-2', sender: 'me', author: 'Lewis', time: '19:43:05', text: '红钻贵族就是不一样 /酷' },
    { id: 'ml-3', sender: 'them', author: '木兰的少女心', time: '19:43:51', text: '嘻嘻~ 等会一起打 QQ 堂吗，或者挂着电脑养 Q 宠！' },
  ],
  prince: [
    { id: 'pr-1', sender: 'them', author: '冷酷王子', time: '21:05:30', text: '兄弟，上线没？网吧五连坐缺个打野，速度来 /酷' },
    { id: 'pr-2', sender: 'me', author: 'Lewis', time: '21:06:12', text: '我在家听歌玩贪吃蛇呢，过会儿上号！' },
    { id: 'pr-3', sender: 'them', author: '冷酷王子', time: '21:07:03', text: '行，记得挂 QQ 攒太阳升级，我今天刚升到两个月亮 /强' },
  ],
  juejiang: [
    { id: 'jj-1', sender: 'them', author: '╭倔强ζ女孩╮', time: '18:20:44', text: '最近又换了个非主流签名，感觉整个人都文艺了 /微笑' },
    { id: 'jj-2', sender: 'me', author: 'Lewis', time: '18:21:19', text: '哈哈，这火星文当年最流行了' },
  ],
  ruoshui: [
    { id: 'rs-1', sender: 'them', author: '上善若水', time: '17:50:12', text: '明天周末一起去打球吗？记得带 MP3 过来拷歌 /握手' },
    { id: 'rs-2', sender: 'me', author: 'Lewis', time: '17:51:04', text: '妥妥的，刚下了几首周杰伦和陈奕迅的歌！' },
  ],
  fairy: [
    { id: 'fy-1', sender: 'them', author: '温柔小仙女', time: '22:08:15', text: '好困哦，今天我的 Q 宠又去打工赚元宝了 /咖啡' },
    { id: 'fy-2', sender: 'me', author: 'Lewis', time: '22:09:02', text: '别忘了给它洗个澡喂小鱼干~' },
  ],
  classgroup: [
    { id: 'cg-0', sender: 'system', author: '系统', time: '19:00:00', text: '“冷酷王子” 加入了群聊。' },
    { id: 'cg-1', sender: 'them', author: '冷酷王子', time: '19:12:08', text: '有人玩劲舞团或者跑跑卡丁车吗？电信一区走起！' },
    { id: 'cg-2', sender: 'them', author: '星空女神', time: '19:13:21', text: '刚偷完整个群的菜，美滋滋 /偷笑' },
    { id: 'cg-3', sender: 'them', author: '温柔小仙女', time: '19:14:05', text: '谁帮我空间点个赞，互踩必回 /爱心' },
  ],
}

/** Legacy list kept for the scripts; faces are resolved by src/lib/qq-face.ts. */
export const QQ_EMOTICONS = [
  { code: '/微笑', glyph: '微笑' },
  { code: '/偷笑', glyph: '偷笑' },
  { code: '/酷', glyph: '酷' },
  { code: '/强', glyph: '强' },
  { code: '/咖啡', glyph: '咖啡' },
  { code: '/握手', glyph: '握手' },
  { code: '/爱心', glyph: '爱心' },
  { code: '/疑问', glyph: '疑问' },
] as const

type TemplateVariant = { readonly id: string; readonly text: string }

const TOPIC_TEMPLATES: Record<string, readonly TemplateVariant[]> = {
  qzone: [
    { id: 'qz-1', text: '马上过去你空间留言！记得也给我的黄钻日记点个赞哦 /微笑' },
    { id: 'qz-2', text: '刚才顺路帮你把空间农场的菜收了哈哈，记得回来互踩空间呀 /偷笑' },
    { id: 'qz-3', text: '你空间那个背景音乐和装修太复古了吧，已经留在访客记录里啦 /强' },
  ],
  qzone_group: [
    { id: 'qzg-1', text: '已回踩空间！顺便帮你把农场里的杂草也拔了 /强' },
    { id: 'qzg-2', text: '全群都在偷菜，刚给几位空间都踩了一圈 /偷笑' },
  ],
  music: [
    { id: 'mu-1', text: '我也超爱用千千静听！最近《晴天》《素颜》和《江南》一直单曲循环呢 /咖啡' },
    { id: 'mu-2', text: '千千静听配 Linkin Park 和艾薇儿真是当年的灵魂，右下角还能随时切歌 /酷' },
    { id: 'mu-3', text: '刚才千千静听刚好随机到孙燕姿《遇见》，一下子把记忆拉回 2008 年了 /微笑' },
  ],
  games: [
    { id: 'gm-1', text: '走呀！“开始 → Programs → Games”里面贪吃蛇、扫雷和俄罗斯方块都能玩，比比谁分高 /酷' },
    { id: 'gm-2', text: 'Games 里的俄罗斯方块我已经刷到好几百行啦，你先开一局试试？/偷笑' },
  ],
  pet: [
    { id: 'pt-1', text: '嘿嘿，这套 QQ 秀配桌面那个 Q 宠小企鹅是不是超有那味儿了 /偷笑' },
    { id: 'pt-2', text: '别忘了给桌面右下角的 Q 宠洗个澡喂点吃的，不然它会坐在地上打盹的 /爱心' },
  ],
  greeting: [
    { id: 'gr-1', text: '在呢在呢！挂着 QQ 挂机攒太阳呢，今天上线挺早呀 /微笑' },
    { id: 'gr-2', text: '哈喽~ 刚切回来，这会正听歌逛桌面呢，找我啥事呀？/咖啡' },
  ],
  greeting_repeat: [
    { id: 'grr-1', text: '刚不是回你在嘛哈哈哈，你那边打字是不是在看别的窗口呀 /偷笑' },
    { id: 'grr-2', text: '在的在的！挂 Q 一直亮着呢，直接说就行 /微笑' },
  ],
  farewell: [
    { id: 'fw-1', text: '行呀 886~ 记得挂满两小时再下线，明日太阳等级见 /握手' },
    { id: 'fw-2', text: '晚安/拜拜~ 有空随时 Q 我！/微笑' },
  ],
  laugh: [
    { id: 'la-1', text: '哈哈哈看把你乐的，2008 年那会儿网上冲浪就是这么开心 /偷笑' },
    { id: 'la-2', text: '笑死，感觉回到了网吧包夜挂级的时候 /酷' },
  ],
}

const BUDDY_GENERAL_TEMPLATES: Record<QQBuddyId, readonly TemplateVariant[]> = {
  xingkong: [
    { id: 'xk-g1', text: '哈哈收到~ 刚才我去空间浇花了，今天天气真不错 /微笑' },
    { id: 'xk-g2', text: '嘀嘀嘀~ 对了，你的个人签名是不是也该换句火星文了呀 /偷笑' },
    { id: 'xk-g3', text: '刚刚切出去看了眼千千静听，这首歌当年循环了整个夏天 /咖啡' },
  ],
  mulan: [
    { id: 'ml-g1', text: '真的嘛~ 昨天刚续了会员，今天头像亮闪闪的 /爱心' },
    { id: 'ml-g2', text: '等会下线我给你留个言板，记得看哦 /微笑' },
    { id: 'ml-g3', text: '嘻嘻，话说我新配的 QQ 秀裙子是不是还蛮衬头像的 /偷笑' },
  ],
  prince: [
    { id: 'pr-g1', text: '妥了，这波操作稳得很 /酷 挂机升个太阳先！' },
    { id: 'pr-g2', text: '收到！晚上网吧语音开黑，不见不散 /握手' },
    { id: 'pr-g3', text: '刚回来，刚刚去买瓶冰红茶了，现在网速稳着呢 /强' },
  ],
  juejiang: [
    { id: 'jj-g1', text: '嗯嗯，保持这份淡然的感觉就对啦~ ★' },
    { id: 'jj-g2', text: '刚传了几张大头贴进相册，待会发给你看 /微笑' },
    { id: 'jj-g3', text: '刚才手头有点事忙完了，偶尔听着老歌发会儿呆也不错 /咖啡' },
  ],
  ruoshui: [
    { id: 'rs-g1', text: '行，就这么定了！回头我把新下的 MP3 传给你 /强' },
    { id: 'rs-g2', text: '哈哈没问题，等我这边忙完这一阵子~' },
    { id: 'rs-g3', text: '周末球场老地方见，记得带上你的 MP3 和耳机 /握手' },
  ],
  fairy: [
    { id: 'fy-g1', text: '哇好呀~ 我的 Q 宠宝贝刚吃完小鱼干正在睡觉 Zzz /爱心' },
    { id: 'fy-g2', text: '嗯呐，听点轻音乐心情会好很多呢 /咖啡' },
    { id: 'fy-g3', text: '小企鹅今天打工又赚到元宝了，开心转圈圈 /微笑' },
  ],
  classgroup: [
    { id: 'cg-g1', text: '温柔小仙女：+1！今晚一起挂机刷等级呀 /微笑' },
    { id: 'cg-g2', text: '上善若水：刚给群相册传了新图，大家快去看 /强' },
    { id: 'cg-g3', text: '星空女神：谁在挂千千静听呀，推荐一首好听的歌呗 /咖啡' },
  ],
}

function pickUnusedVariant(
  variants: readonly TemplateVariant[],
  usedIds: readonly string[],
  randomFn: () => number,
): TemplateVariant {
  const used = new Set(usedIds)
  const fresh = variants.filter((v) => !used.has(v.id))
  const pool = fresh.length > 0 ? fresh : variants
  return pool[Math.floor(randomFn() * pool.length)] ?? variants[0]
}

function classifyTopic(buddyId: QQBuddyId, rawInput: string, memory: QQBuddyDialogueMemory): string {
  const input = rawInput.trim().toLowerCase()
  if (/(空间|踩|留言|农场|偷菜)/.test(input)) return buddyId === 'classgroup' ? 'qzone_group' : 'qzone'
  if (/(歌|音乐|千千静听|周杰伦|许嵩|陈奕迅|林俊杰|孙燕姿|五月天|艾薇儿|linkin|coldplay|westlife|听)/.test(input))
    return 'music'
  if (/(游戏|贪吃蛇|扫雷|俄罗斯方块|玩)/.test(input)) return 'games'
  if (/(qq秀|好看|衣服|宠物|企鹅|q宠)/.test(input)) return 'pet'
  if (/(886|拜拜|再见|下了|晚安|bye)/.test(input)) return 'farewell'
  if (/^(哈哈+|笑死|lol|hh+|233+)/.test(input)) return 'laugh'
  if (/(在吗|在嘛|hello|hi|你好|哈喽)/.test(input)) {
    return memory.greeted ? 'greeting_repeat' : 'greeting'
  }
  return 'general'
}

export function generateQQReply(
  buddyId: QQBuddyId,
  rawInput: string,
  memory: QQBuddyDialogueMemory = INITIAL_BUDDY_MEMORY,
  randomFn: () => number = Math.random,
): string {
  const topic = classifyTopic(buddyId, rawInput, memory)
  const pool = topic === 'general' ? BUDDY_GENERAL_TEMPLATES[buddyId] ?? BUDDY_GENERAL_TEMPLATES.xingkong : TOPIC_TEMPLATES[topic]
  return pickUnusedVariant(pool, memory.usedTemplateIds, randomFn).text
}

function typingMsFor(text: string): number {
  return Math.min(2500, Math.max(1200, 950 + text.length * 26))
}

export function planQQReply(
  buddyId: QQBuddyId,
  rawInput: string,
  memory: QQBuddyDialogueMemory = INITIAL_BUDDY_MEMORY,
  randomFn: () => number = Math.random,
): QQReplyPlan {
  const buddy = QQ_BUDDIES.find((b) => b.id === buddyId) ?? QQ_BUDDIES[0]
  const topic = classifyTopic(buddyId, rawInput, memory)
  const pool = topic === 'general' ? BUDDY_GENERAL_TEMPLATES[buddyId] ?? BUDDY_GENERAL_TEMPLATES.xingkong : TOPIC_TEMPLATES[topic]
  const chosen = pickUnusedVariant(pool, memory.usedTemplateIds, randomFn)
  const typingDurationMs = typingMsFor(chosen.text)
  const baseReadDelay = buddy.status === 'Q我吧' ? 750 : 950 + Math.round(randomFn() * 350)

  if ((buddy.status === '离开' || buddy.status === '忙碌') && memory.turnCount === 0) {
    const autoText =
      buddy.status === '离开'
        ? '【自动回复】人不在电脑前，可能去网吧或买饮料了，看到消息马上回你~'
        : '【自动回复】现在处于忙碌状态，处理完手头事立刻回复你 ★'
    return {
      topic,
      usedTemplateId: chosen.id,
      messages: [
        {
          author: buddy.name,
          text: autoText,
          readDelayMs: 420,
          typingDurationMs: 220,
          isAutoReply: true,
        },
        {
          author: buddy.name,
          text: chosen.text,
          readDelayMs: 1450,
          typingDurationMs,
        },
      ],
    }
  }

  return {
    topic,
    usedTemplateId: chosen.id,
    messages: [
      {
        author: buddy.name,
        text: chosen.text,
        readDelayMs: baseReadDelay,
        typingDurationMs,
      },
    ],
  }
}

export function planNudgeReply(
  buddyId: QQBuddyId,
  nudgeCount: number,
): QQPlannedMessage {
  const buddy = QQ_BUDDIES.find((b) => b.id === buddyId) ?? QQ_BUDDIES[0]
  if (buddyId === 'classgroup') {
    return {
      author: buddy.name,
      text: '冷酷王子：谁又在群里狂抖窗口啦，屏幕都要震坏了哈哈 /酷',
      readDelayMs: 650,
      typingDurationMs: 1250,
    }
  }
  const lines = [
    '吓我一跳！窗口一直在晃 /偷笑 咋啦找我有事呀？',
    '喂喂怎么又抖屏幕呀，刚刚正在千千静听里切歌呢 /微笑',
    '再抖我可要切“离开”防打扰咯 /偷笑 快说啥事！',
  ]
  const text = lines[Math.min(nudgeCount, lines.length - 1)]
  return {
    author: buddy.name,
    text,
    readDelayMs: 600,
    typingDurationMs: typingMsFor(text),
  }
}
