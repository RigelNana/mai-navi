import type { Catalog } from '../model.ts'

export type MatchField = 'id' | 'title' | 'alias' | 'kana' | 'artist' | 'level'

export type SearchMatch = {
  id: number
  score: number
  field: MatchField
  hint?: string
}

// Common Japanese Kanji / Traditional Chinese -> Simplified Chinese folding map
const CJK_PAIRS =
  '桜樱櫻樱夢梦愛爱龍龙竜龙黒黑剣剑劍剑戦战戰战撃击擊击響响樂乐楽乐悪恶惡恶姫姬焔焰涙泪淚泪華华絶绝絕绝終终壊坏壞坏紅红蒼苍暁晓曉晓風风雲云鳥鸟獸兽霊灵靈灵東东強强銀银鉄铁鐵铁鋼钢閃闪鏡镜輪轮時时陽阳園园電电車车線线機机声声聲声飛飞駆驱驅驱殺杀願愿実实實实偽伪虚虚虛虚無无遠远間间変变變变転转轉转襲袭滅灭創创紀纪伝传傳传説说說说語语詩诗話话劇剧場场館馆門门橋桥島岛郷乡鄉乡絵绘繪绘画画畫画緑绿綠绿黄黄黃黄円圆圓圆万万萬万双双雙双対对對对極极聖圣乱乱亂乱騒骚騷骚静静靜静熱热温温溫温凍冻焼烧燒烧砕碎繋系繫系結结開开閉闭続续續续進进堕堕墮堕満满滿满残残殘残覚觉覺觉遊游戯戏戲戏恋恋戀恋絆绊縁缘緣缘運运罰罚審审護护勝胜敗败負负闘斗鬥斗争争爭争競竞試试練练習习業业術术陣阵獄狱煉炼異异衛卫輝辉燦灿爛烂麗丽醜丑児儿兒儿親亲敵敌師师職职芸艺藝艺気气氣气勢势圧压壓压衝冲発发發发弾弹彈弹砲炮銃铳鎧铠鱗鳞髪发髮发顔颜顏颜歯齿齒齿跡迹傷伤紋纹記记録录錄录書书紙纸頁页冊册図图圖图鑑鉴辞辞辭辞暦历曆历誌志報报聞闻雑杂雜杂貨货宝宝寶宝鉱矿礦矿銅铜鉛铅錫锡鈴铃鐘钟針针網网籠笼壺壶鍋锅炉炉爐炉灯灯燈灯燭烛煙烟塵尘樹树葉叶種种餅饼飯饭麺面麵面薬药藥药塩盐鹽盐渋涩澀涩鳴鸣調调詠咏読读讀读塗涂織织縫缝編编紡纺縛缚奪夺盗盗盜盗隠隐隱隐潜潜潛潜見见視视観观觀观窺窥聴听聽听触触觸触躍跃帰归歸归届届屆届過过達达廃废廢废潰溃錯错悩恼惱恼嘆叹驚惊許许謝谢讃赞讚赞罵骂棲栖労劳勞劳買买売卖賣卖貸贷与与與与納纳広广廣广狭狭狹狭長长遅迟遲迟旧旧舊旧軽轻輕轻軟软純纯単单單单複复簡简難难険险險险災灾栄荣榮荣興兴裏里裡里後后辺边邊边際际側侧頂顶塊块嵐岚霧雾脈脉動动飲饮餓饿渇渴飽饱國国學学總总會会來来為为爲为經经當当從从體体還还現现關关問问題题號号頭头點点義义陰阴鳳凤魚鱼蟲虫斬斩廻回迴回詞词駅站鎖锁鍵键済济濟济淺浅淵渊濤涛瀾澜濱滨灣湾獨独獵猎獻献環环聯联聰聪艦舰蘇苏藍蓝蘭兰處处覽览計计訊讯討讨訓训託托設设訴诉診诊証证證证評评該该詳详誇夸認认誕诞誘诱誠诚誰谁談谈請请論论諸诸諾诺謀谋謂谓謎谜謹谨識识譜谱譯译議议譽誉讓让貝贝貞贞財财貢贡貧贫販贩貪贪貫贯責责貯贮貴贵費费貼贴貿贸賀贺賃镇賄贿資资賈贾賊贼賑赈賓宾賜赐賞赏賢贤賤贱賦赋質质賭赌賴赖賺赚購购賽赛贈赠贊赞贏赢趙赵趕赶趨趋軌轨軍军軒轩較较載载輔辅輩辈輸输轟轰農农這这違违連连遙遥遜逊遞递適适遮遮選选遺遗邁迈郵邮鄰邻鄭郑鄧邓酔醉醫医醬酱釀酿釈释釋释釣钓鈍钝鉢钵銘铭鋭锐銳锐銷销銹锈鋒锋錐锥錦锦鍛锻鏈链鑒鉴鑽钻閏闰閑闲悶闷閘闸鬧闹閥阀閣阁閱阅闇暗闊阔闖闯闡阐陳陈陸陆隊队階阶隣邻隨随雞鸡離离霸霸霹雳韓韩韻韵頃顷項项順顺須须預预頑顽頓顿頒颁頌颂領领頗颇頻频顆颗額额顛颠類类顧顾顯显飄飘飢饥飾饰飼饲餌饵養养餘余餡馅饒饶饑饥馬马馭驭馳驰馴驯駁驳駐驻駒驹駕驾駝驼駭骇駿骏騎骑騙骗驕骄驗验驟骤鬱郁魅魅魯鲁鮮鲜鯨鲸鴉鸦鴨鸭鴻鸿鵝鹅鶴鹤鷹鹰麥麦點点黨党齊齐齋斋齡龄龜龟亀龟'

const CJK_MAP = new Map<string, string>()
for (let i = 0; i < CJK_PAIRS.length - 1; i += 2) {
  CJK_MAP.set(CJK_PAIRS[i], CJK_PAIRS[i + 1])
}

const LATIN_SPECIAL: Record<string, string> = {
  ø: 'o',
  ł: 'l',
  đ: 'd',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  þ: 'th',
  ð: 'd',
}

// Verified popular maimai CN/JP community aliases mapped to catalog song indexes
const ALIAS_MAP: Record<number, string[]> = {
  45: ['吹喇叭', '滑稽', '吹雪', 'ochamekinou'],
  100: ['琪露诺', '笨蛋', '9', 'cirno'],
  101: ['坏苹果', 'badapple'],
  105: ['夜骑士', '花之夜', 'knightofnights'],
  123: ['垃圾人偶', '破烂人偶', 'garakuta'],
  131: ['火炎地狱', 'kaen'],
  176: ['患部', '永琳', '疯狂的优昙华院'],
  177: ['青蛙', 'kero'],
  219: ['牛奶', 'oshama', '奥沙马'],
  228: ['圣剑', '咖喱棒', 'caliburne'],
  245: ['消失', '初音未来的消失', 'shoushitsu'],
  259: ['天国地狱', '天堂', 'contrapasso'],
  273: ['皇冠', '王冠', 'glorious'],
  298: ['阿妈', 'amazing', 'mighty'],
  343: ['天火', '火神', 'ame'],
  362: ['冲突', '打架歌', 'conflict'],
  416: ['麒麟', 'kirin'],
  431: ['夏露露', 'charles'],
  445: ['砂之行星', 'sandplanet'],
  447: ['妄想感伤', '妄想感伤代偿联盟', 'mkdr'],
  452: ['世界征服者', 'wv', 'vanquisher'],
  461: ['激唱', '初音未来的激唱', 'gekishou'],
  465: ['xevel', '雪糕'],
  479: ['自由潜水', 'fd', 'freedomdive'],
  492: ['洛基', 'roki'],
  497: ['qzk', '茄子', 'qzkago'],
  500: ['史瓦西', '黑洞', 'schwarzschild'],
  513: ['雷切', 'raikiri'],
  517: ['皇帝', '帝', 'emperor'],
  518: ['潘多拉', '白潘', '紫潘', '大潘', 'pandora'],
  521: ['星之海', 'altale'],
  522: ['最终鬼畜妹', '二小姐', 'flandre'],
  531: ['提妈', 'tiamat'],
  532: ['你的名字', 'zenzenzense'],
  537: ['翡翠鸟', 'halcyon'],
  569: ['融化', 'melt'],
  609: ['135', '封焰', '135秒'],
  613: ['瓦尔', 'valsqotch'],
  663: ['轩辕十四', '狮子王', 'regulus'],
  679: ['少女解剖', 'otomekaibou'],
  686: ['毒液', 'venom'],
  688: ['明日夜空哨戒班', '哨戒班'],
  738: ['国王', 'king'],
  739: ['幽灵东京', 'yuureitokyo', 'yureitokyo'],
  769: ['宿星', '宿星审判', 'shukusei'],
  816: ['再见宣言', 'goodbyesengen'],
  818: ['延迟列车', 'lagtrain'],
  827: ['回回奇谭', '咒术回战', 'kaikaikitan'],
  836: ['solips', '白日食', '索利普斯'],
  860: ['吸血鬼', 'vampire'],
  867: ['空白', '全角空格', '空格'],
  921: ['踊', 'odo'],
  922: ['伪物', 'phony'],
  947: ['眩晕', 'kyukurarin'],
  956: ['美德', 'virtus'],
  986: ['像神一样', '神一样', 'kamippoina'],
  988: ['阿修罗', '阿修罗酱', 'ashurachan'],
  996: ['主播女孩', '超天酱', 'overdose'],
  1036: ['潜在王国', '潜王', 'lk', 'latent'],
  1066: ['阿波罗', '太阳神', 'apollo'],
  1067: ['拉普达', '天空之城', 'raputa'],
  1088: ['系', '白系', '紫系', '系着', 'tsunagite'],
  1095: ['不知醉', 'yoidoreshirazu'],
  1097: ['强风大背头', '大背头', '强风', 'kyoufuu'],
  1104: ['爱豆', '偶像', 'idol', '我推的孩子'],
  1106: ['兔子洞', 'rabbithole'],
  1108: ['网瘾', 'yamero'],
  1155: ['爱包舞厅', 'aipao', 'aibao'],
  1157: ['唱', 'show'],
  1175: ['人狂热', 'hitomania'],
  1176: ['医学', 'igaku'],
  1179: ['勇者', '芙莉莲', 'yuusha', 'yusha'],
  1202: ['超载', '覆盖', 'override'],
  1222: ['bibideba', '星街'],
  1227: ['催眠术', 'mesmerizer'],
  1282: ['少女灵', 'shoujorei'],
  1298: ['监控', 'monitoring'],
  1300: ['俄罗斯方块', 'tetris'],
  1379: ['兔兔摇', '小兔', 'usagiflap'],
  1412: ['魔法仕挂', '魔法幻想曲'],
  1420: ['千本樱', 'senbonzakura'],
  1422: ['炉心融解', 'roshinyuukai'],
  1423: ['双重套索', 'doublelariat'],
  1426: ['ageageagain', '炸鸡块'],
  1443: ['白雪公主', '白雪姬', 'shiroiyuki'],
}

// Katakana digraphs & monographs -> Hepburn romaji
const KANA_DIGRAPHS: Record<string, string> = {
  キャ: 'kya', キュ: 'kyu', キョ: 'kyo',
  シャ: 'sha', シュ: 'shu', ショ: 'sho',
  チャ: 'cha', チュ: 'chu', チョ: 'cho',
  ニャ: 'nya', ニュ: 'nyu', ニョ: 'nyo',
  ヒャ: 'hya', ヒュ: 'hyu', ヒョ: 'hyo',
  ミャ: 'mya', ミュ: 'myu', ミョ: 'myo',
  リャ: 'rya', リュ: 'ryu', リョ: 'ryo',
  ギャ: 'gya', ギュ: 'gyu', ギョ: 'gyo',
  ジャ: 'ja', ジュ: 'ju', ジョ: 'jo',
  ビャ: 'bya', ビュ: 'byu', ビョ: 'byo',
  ピャ: 'pya', ピュ: 'pyu', ピョ: 'pyo',
  ティ: 'ti', ディ: 'di', ファ: 'fa', フィ: 'fi', フェ: 'fe', フォ: 'fo',
  ウィ: 'wi', ウェ: 'we', ウォ: 'wo', ヴァ: 'va', ヴィ: 'vi', ヴェ: 've', ヴォ: 'vo',
  ツァ: 'tsa', ツィ: 'tsi', ツェ: 'tse', ツォ: 'tso', チェ: 'che', シェ: 'she', ジェ: 'je',
}

const KANA_SINGLE: Record<string, string> = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o',
  カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
  サ: 'sa', シ: 'shi', ス: 'su', セ: 'se', ソ: 'so',
  タ: 'ta', チ: 'chi', ツ: 'tsu', テ: 'te', ト: 'to',
  ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho',
  マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
  ヤ: 'ya', ユ: 'yu', ヨ: 'yo',
  ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro',
  ワ: 'wa', ヲ: 'wo', ン: 'n',
  ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go',
  ザ: 'za', ジ: 'ji', ズ: 'zu', ゼ: 'ze', ゾ: 'zo',
  ダ: 'da', ヂ: 'ji', ヅ: 'zu', デ: 'de', ド: 'do',
  バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po',
  ァ: 'a', ィ: 'i', ゥ: 'u', ェ: 'e', ォ: 'o',
  ャ: 'ya', ュ: 'yu', ョ: 'yo', ヴ: 'vu',
}

export function kanaToRomaji(input: string): string {
  const kata = input.replace(/[ぁ-ゖ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 96))
  let out = ''
  for (let i = 0; i < kata.length; i++) {
    const ch = kata[i]
    if (ch === 'ッ') {
      const next = KANA_DIGRAPHS[kata.slice(i + 1, i + 3)] || KANA_SINGLE[kata[i + 1]] || ''
      if (next) out += next[0]
      continue
    }
    if (ch === 'ー') {
      const prev = out[out.length - 1]
      if (prev && 'aiueo'.includes(prev)) out += prev
      continue
    }
    const pair = kata.slice(i, i + 2)
    if (KANA_DIGRAPHS[pair]) {
      out += KANA_DIGRAPHS[pair]
      i++
      continue
    }
    if (KANA_SINGLE[ch]) {
      out += KANA_SINGLE[ch]
      continue
    }
    out += ch
  }
  return out
}

// Fold voiced/unvoiced and Hepburn/Kunrei variants so "senbonzakura" matches "センホンサクラ" (senhonsakura)
export function foldRomaji(input: string): string {
  return input
    .toLowerCase()
    .replace(/shi|syi|si|ji|zi/g, 'si')
    .replace(/chi|ti|di/g, 'ti')
    .replace(/tsu|tu|du|zu/g, 'tu')
    .replace(/fu|hu/g, 'hu')
    .replace(/sha|sya|ja|zya/g, 'sya')
    .replace(/shu|syu|ju|zyu/g, 'syu')
    .replace(/sho|syo|jo|zyo/g, 'syo')
    .replace(/cha|tya|cya/g, 'tya')
    .replace(/chu|tyu|cyu/g, 'tyu')
    .replace(/cho|tyo|cyo/g, 'tyo')
    .replace(/[bpv]/g, 'h')
    .replace(/g/g, 'k')
    .replace(/d/g, 't')
    .replace(/z/g, 's')
    .replace(/c/g, 'k')
    .replace(/([a-z])\1+/g, '$1')
}

export function foldCjk(input: string): string {
  let out = ''
  for (const ch of input) {
    out += CJK_MAP.get(ch) ?? ch
  }
  return out
}

export function normalizeText(input: string): string {
  const base = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[øłđæœßþð]/g, (c) => LATIN_SPECIAL[c] ?? c)
    .replace(/[ぁ-ゖ]/g, (t) => String.fromCharCode(t.charCodeAt(0) + 96))
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u3099\u309a]/gu, '')
  return foldCjk(base).replace(/[\s\p{P}\p{S}]+/gu, '')
}

// Preserve spaces for word-boundary detection while folding characters
function normalizeWords(input: string): string {
  const base = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[øłđæœßþð]/g, (c) => LATIN_SPECIAL[c] ?? c)
    .replace(/[ぁ-ゖ]/g, (t) => String.fromCharCode(t.charCodeAt(0) + 96))
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u3099\u309a]/gu, '')
  return foldCjk(base)
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isAsciiWord(s: string): boolean {
  return /^[a-z0-9]+$/.test(s)
}

function isLevelToken(s: string): boolean {
  return /^([1-9]|1[0-5])(\+|\.\d)?$/.test(s)
}

// Fast subsequence match returning tightness penalty (null if no match)
function subsequencePenalty(haystack: string, needle: string): number | null {
  if (needle.length < 2 || needle.length > haystack.length) return null
  let hi = 0
  let gaps = 0
  let first = -1
  let prev = -1
  for (let ni = 0; ni < needle.length; ni++) {
    const pos = haystack.indexOf(needle[ni], hi)
    if (pos < 0) return null
    if (first < 0) first = pos
    if (prev >= 0 && pos > prev + 1) gaps += pos - prev - 1
    prev = pos
    hi = pos + 1
  }
  const span = prev - first + 1
  if (span > needle.length * 3.2 + 4) return null
  return gaps * 0.5 + first * 0.15
}

type IndexedSong = {
  id: number
  cnId?: number
  rawTitle: string
  titleNorm: string
  titleWords: string
  artistNorm: string
  artistWords: string
  kanaNorms: string[]
  romajiFolded: string[]
  aliasesRaw: string[]
  aliasesNorm: string[]
  levels: Set<string>
  ratings: Set<string>
  pos: number
}

export type SongSearchIndex = {
  search: (query: string, filterFn?: (id: number) => boolean) => SearchMatch[]
}

export function createSearchIndex(catalog: Catalog): SongSearchIndex {
  const { songs, cs, T } = catalog

  const levelsBySong: Set<string>[] = songs.map(() => new Set())
  const ratingsBySong: Set<string>[] = songs.map(() => new Set())
  for (const chart of cs) {
    const lv = T[2][chart.l]
    if (lv) levelsBySong[chart.i].add(lv.toLowerCase())
    if (chart.ds != null) ratingsBySong[chart.i].add((chart.ds / 10).toFixed(1))
  }

  const entries: IndexedSong[] = songs.map((song, id) => {
    const aliasesRaw = ALIAS_MAP[id] ?? []
    const kanaSources = [song.kana, song.extra].filter(Boolean)
    const kanaNorms = [...new Set(kanaSources.map(normalizeText).filter(Boolean))]
    const romajiSet = new Set<string>()
    for (const src of [song.name, song.kana, song.extra]) {
      if (!src) continue
      const r = foldRomaji(kanaToRomaji(src).replace(/[^a-zA-Z0-9]/g, ''))
      if (r) romajiSet.add(r)
    }
    return {
      id,
      cnId: song.cnId,
      rawTitle: song.name,
      titleNorm: normalizeText(song.name),
      titleWords: normalizeWords(song.name),
      artistNorm: normalizeText(song.artist),
      artistWords: normalizeWords(song.artist),
      kanaNorms,
      romajiFolded: [...romajiSet],
      aliasesRaw,
      aliasesNorm: aliasesRaw.map(normalizeText).filter(Boolean),
      levels: levelsBySong[id],
      ratings: ratingsBySong[id],
      pos: song.pos,
    }
  })

  function scoreToken(
    entry: IndexedSong,
    rawToken: string,
    normToken: string,
    romajiToken: string,
  ): { score: number; field: MatchField; hint?: string } | null {
    // 1. Exact ID matching (#123, cnId, or pure numeric ID)
    const hashMatch = /^#(\d+)$/.exec(rawToken)
    if (hashMatch) {
      const num = Number(hashMatch[1])
      if (entry.cnId === num) return { score: 0, field: 'id', hint: `国服 #${num}` }
      if (entry.id === num) return { score: 1, field: 'id', hint: `编号 #${num}` }
      return null
    }

    if (/^\d+$/.test(rawToken)) {
      const num = Number(rawToken)
      if (entry.cnId === num) return { score: 0.5, field: 'id', hint: `ID #${num}` }
      if (entry.id === num && entry.cnId == null) return { score: 2, field: 'id', hint: `ID #${num}` }
    }

    // 2. Exact title match (even for whitespace/symbol-only titles)
    if (entry.rawTitle.toLowerCase() === rawToken.toLowerCase()) {
      return { score: 1, field: 'title' }
    }

    let bestScore = Infinity
    let bestField: MatchField = 'title'
    let bestHint: string | undefined

    const consider = (score: number, field: MatchField, hint?: string) => {
      if (score < bestScore) {
        bestScore = score
        bestField = field
        bestHint = hint
      }
    }

    // 3. Level or chart constant token (e.g. "14+", "14.9", "13")
    if (isLevelToken(rawToken)) {
      if (entry.ratings.has(rawToken)) {
        consider(12, 'level', `定数 ${rawToken}`)
      } else if (entry.levels.has(rawToken.toLowerCase())) {
        consider(14, 'level', `Lv ${rawToken}`)
      }
    }

    if (normToken) {
      // 4. Title matches (exact > prefix > word boundary > substring > subsequence)
      if (entry.titleNorm === normToken) {
        consider(2, 'title')
      } else if (entry.titleNorm.startsWith(normToken)) {
        consider(8 + entry.titleNorm.length * 0.01, 'title')
      } else if (entry.titleWords.includes(' ' + normToken)) {
        consider(14 + entry.titleNorm.length * 0.01, 'title')
      } else {
        const idx = entry.titleNorm.indexOf(normToken)
        if (idx >= 0) {
          consider(18 + idx * 0.15 + entry.titleNorm.length * 0.01, 'title')
        }
      }

      // 5. Alias matches
      for (let i = 0; i < entry.aliasesNorm.length; i++) {
        const alias = entry.aliasesNorm[i]
        if (alias === normToken) {
          consider(4, 'alias', entry.aliasesRaw[i])
        } else if (alias.startsWith(normToken)) {
          consider(11 + alias.length * 0.01, 'alias', entry.aliasesRaw[i])
        } else if (alias.includes(normToken)) {
          consider(20 + alias.length * 0.01, 'alias', entry.aliasesRaw[i])
        }
      }

      // 6. Kana matches
      for (const kana of entry.kanaNorms) {
        if (kana === normToken) {
          consider(6, 'kana')
        } else if (kana.startsWith(normToken)) {
          consider(15 + kana.length * 0.01, 'kana')
        } else if (kana.includes(normToken)) {
          consider(24 + kana.length * 0.01, 'kana')
        }
      }

      // 7. Artist matches
      if (entry.artistNorm) {
        if (entry.artistNorm === normToken) {
          consider(16, 'artist')
        } else if (entry.artistNorm.startsWith(normToken) || entry.artistWords.includes(' ' + normToken)) {
          consider(22 + entry.artistNorm.length * 0.005, 'artist')
        } else if (entry.artistNorm.includes(normToken)) {
          consider(28 + entry.artistNorm.length * 0.005, 'artist')
        }
      }
    }

    // 8. Romaji folded matches (handles dakuten-stripped kana & romaji input like "tsunagite" / "senbonzakura")
    if (romajiToken.length >= 2 && isAsciiWord(romajiToken)) {
      for (const rom of entry.romajiFolded) {
        if (rom === romajiToken) {
          consider(10, 'kana')
        } else if (rom.startsWith(romajiToken)) {
          consider(19 + rom.length * 0.01, 'kana')
        } else if (rom.includes(romajiToken)) {
          consider(27 + rom.length * 0.01, 'kana')
        }
      }
    }

    // 9. Subsequence fuzzy fallback on title (e.g. "pndora" or "bada" or "qzk")
    if (!isFinite(bestScore) && normToken.length >= 2) {
      const pen = subsequencePenalty(entry.titleNorm, normToken)
      if (pen !== null) {
        consider(36 + pen, 'title')
      }
    }

    return isFinite(bestScore) ? { score: bestScore, field: bestField, hint: bestHint } : null
  }

  function search(query: string, filterFn?: (id: number) => boolean): SearchMatch[] {
    const trimmed = query.trim()
    if (!trimmed) return []

    const rawTokens = trimmed.split(/\s+/).filter(Boolean)
    const prepared = rawTokens.map((raw) => {
      const norm = normalizeText(raw)
      const rom = isAsciiWord(norm) ? foldRomaji(norm) : ''
      return { raw, norm, rom }
    })

    // Also try whole-string match for multi-word titles without spaces (e.g., "bad apple" -> "badapple")
    const wholeNorm = normalizeText(trimmed)
    const wholeRom = isAsciiWord(wholeNorm) ? foldRomaji(wholeNorm) : ''

    const results: SearchMatch[] = []

    for (const entry of entries) {
      if (catalog.visible && !catalog.visible[entry.id]) continue
      if (filterFn && !filterFn(entry.id)) continue

      // Check all tokens match
      let totalScore = 0
      let primaryField: MatchField = 'title'
      let primaryBest = Infinity
      let primaryHint: string | undefined
      let allMatched = true

      for (const tok of prepared) {
        const hit = scoreToken(entry, tok.raw, tok.norm, tok.rom)
        if (!hit) {
          allMatched = false
          break
        }
        totalScore += hit.score
        if (hit.score < primaryBest) {
          primaryBest = hit.score
          primaryField = hit.field
          primaryHint = hit.hint
        }
      }

      if (allMatched) {
        // Bonus if full query matches title directly
        if (prepared.length > 1 && wholeNorm && entry.titleNorm.includes(wholeNorm)) {
          totalScore -= 6
        }
        results.push({
          id: entry.id,
          score: totalScore / prepared.length,
          field: primaryField,
          hint: primaryHint,
        })
        continue
      }

      // Fallback: check concatenated multi-word query against aliases/romaji (e.g. "bad apple" vs alias "badapple")
      if (prepared.length > 1) {
        const wholeHit = scoreToken(entry, trimmed, wholeNorm, wholeRom)
        if (wholeHit) {
          results.push({
            id: entry.id,
            score: wholeHit.score + 2,
            field: wholeHit.field,
            hint: wholeHit.hint,
          })
        }
      }
    }

    results.sort((a, b) => a.score - b.score || entries[a.id].pos - entries[b.id].pos)
    return results
  }

  return { search }
}

/**
 * Compute highlight segments for displaying matched text cleanly in search results.
 */
export function getHighlightSegments(
  text: string,
  query: string,
): { text: string; hit: boolean }[] {
  const trimmed = query.trim()
  if (!trimmed || !text) return [{ text, hit: false }]

  const tokens = trimmed
    .split(/\s+/)
    .map((t) => normalizeText(t))
    .filter((t) => t.length > 0)
  if (!tokens.length) return [{ text, hit: false }]

  // Build normalized char -> original string index mapping
  const chars = Array.from(text)
  const normChars: string[] = []
  const origIdx: number[] = []
  chars.forEach((ch, idx) => {
    const n = normalizeText(ch)
    if (n) {
      for (const nc of n) {
        normChars.push(nc)
        origIdx.push(idx)
      }
    }
  })

  const normStr = normChars.join('')
  const marked = new Array<boolean>(chars.length).fill(false)

  for (const tok of tokens) {
    const pos = normStr.indexOf(tok)
    if (pos >= 0) {
      const start = origIdx[pos]
      const end = origIdx[pos + tok.length - 1]
      for (let k = start; k <= end; k++) marked[k] = true
    }
  }

  const segments: { text: string; hit: boolean }[] = []
  for (let i = 0; i < chars.length; i++) {
    const prev = segments[segments.length - 1]
    if (prev && prev.hit === marked[i]) {
      prev.text += chars[i]
    } else {
      segments.push({ text: chars[i], hit: marked[i] })
    }
  }
  return segments
}
