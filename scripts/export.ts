import { copyFileSync, mkdirSync, writeFileSync, createWriteStream } from 'node:fs'
import { once } from 'node:events'
import { oneOrder, cuts, observed, types, diffs } from '../src/model.ts'
import { type Catalog } from '../src/model.ts'
import { read, matrixFile } from './data.ts'
import { buildProfile, type CNData, CN, ratingDifferences } from '../src/profiles.ts'
const base = read<Catalog>(matrixFile)
const cnOnly = process.argv.includes('--cn')
const chinese = read<CNData>('src/cn.json')
const line = (xs: (number | string)[]) =>
  xs.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(',') + '\r\n'
const headers = [
  '范围',
  '组合',
  'Filtering',
  'Sorting',
  '难度记忆',
  '偏好',
  'Tab序',
  'Tab',
  '组内序',
  '歌曲编号',
  '曲名',
  '谱面编号',
  '实际谱型',
  '实际难度',
  '等级',
  '定数',
  'BPM',
  '排序日期',
  '日期估算',
  '曲名序',
  'sort',
  '与右项关系',
]
const root = cnOnly ? 'orders/CN1.60' : 'orders'
mkdirSync(root, { recursive: true })
const summary = cnOnly
  ? [
      '# MaiNavi · 舞萌 DX 2027 国服 CN1.60',
      '',
      '2026 年 12 月 19 日快照。含解锁谱，排除宴会场、已停用的《テトリス》《モニタリング》与仅水鱼保留的《Burn My Soul》。默认 1,307 首、5,611 张谱面。导航器可按需隐藏解锁谱或加入《Burn My Soul》。',
      '',
      'old-first 提供 20 种组合。01–04 为 Genre，05–08 为 Title，09–12 为 Lv，13–16 为 Version，17–20 为 All。组内依次为 Song Title、Lv、Date、BPM。new-first 提供 Version 方向相反的四份替换表，另外 16 份相同。每个非空 Tab 后均有 RANDOM。非 Lv 分类可按 5 档难度与 2 种谱型偏好筛选，Lv 分类逐谱列出。',
      '',
      'Version 以歌曲在国服的初出版本分组。默认从旧到新，具体机台方向待验。反转只改变分组顺序。Date 使用谱型收录日，切换难度不改变日期。Lv 先按显示等级，再按定数排列，二者均取国服数据。曲名采用原手录读音序的国服子序列，新增曲《少女A》插入位置及同值次序为推算。未把原标注的局部相邻关系视为国服实测。',
      '',
      '编号为 MaiNavi 本地编号。国服谱面编号按（落雪歌曲 ID + DX 谱偏移 10000）× 10 + 从 0 开始的难度序号生成。ratings.csv 仅列原完整曲库与国服共有谱面的等级或定数差异。bpm.csv 列出共有歌曲的 BPM 差异。mask.csv 逐歌记录收录、解锁条件和可用谱型。charts.csv 按曲名编号、谱型与难度列出两库对照。跨库差异不能直接作为本次官方调级的证据。',
      '',
      '[国服更新公告](https://www.bilibili.com/opus/1277069119177359362) · [落雪](https://maimai.lxns.net/api/v0/maimai/song/list) · [水鱼](https://www.diving-fish.com/api/maimaidxprober/music_data) · [原库元数据](https://github.com/zvuc/otoge-db/tree/main/maimai)',
      '',
    ]
  : [
      '# MaiNavi · 全部基础曲序',
      '',
      '曲库来自 MaiNavi-legacy-2026-12-19-11-31-28.json、此前曲名序、标注记录与后续确认的局部片段。文件中没有玩家成绩。Rank 在菜单中占一格，没有虚构 Rank 内部曲序。',
      '',
      '每个目录包含 20 个 CSV。01–04 为 Genre，05–08 为 Title，09–12 为 Lv，13–16 为 Version，17–20 为 All。每组依次是 Song Title、Lv、Date、BPM。先按难度记忆和偏好筛选，再读 Tab 序及组内序。Lv 分组本身包含所有谱面，与起始难度偏好无关，四个 CSV 各只写一遍。每个非空 Tab 都保留一行 RANDOM。',
      '',
      '7 月 23 日、7 月 31 日、8 月 7 日均按收录日截断，不能还原当时已删除的歌曲或自定义解锁。Full 为全部标注库。日期为谱面属性，估算项有标记。未提供的定数留空。实测指连到右项的局部关系，不能推出全组都准确。切换时间范围可能改变相邻关系。曲名序列来自手录，其余由等级与定数、收录日期或 BPM 升序生成，局部以实测片段为准。未定位的少数曲目保留在表中并标记。',
      '',
      '随附 matrix.json 对应导航器实际输入，格式见源码 README。元数据来源 https://github.com/zvuc/otoge-db/tree/main/maimai',
      '',
    ]
for (const label of cnOnly ? ['old-first', 'new-first'] : cuts) {
  const cut = cnOnly ? CN : label
  const reverse = label === 'new-first'
  const m = cnOnly ? buildProfile(base, chinese, { cut, direction: reverse ? 'new' : 'old' }) : base
  const { songs, cs, T, F, S, views } = m
  const folder = root + '/' + (label || 'Full')
  mkdirSync(folder, { recursive: true })
  let count = 0,
    random = 0
  for (let f = 0; f < 5; f++)
    for (let s = 0; s < 4; s++) {
      if (reverse && f !== 3) continue
      const no = String(4 * f + s + 1).padStart(2, '0')
      const out = createWriteStream(
        folder + '/' + no + '-' + F[f] + '-' + S[s].replaceAll(' ', '') + '.csv',
      )
      out.write('\ufeff' + line(headers))
      for (let r = 0; r < (f === 2 ? 1 : 10); r++) {
        const groups = oneOrder(m, f, s, r, cut)
        let group = 0
        for (const [t, a] of groups.entries()) {
          if (!a.length) continue
          const seen = observed(m, { f, s, r, e: ~t }, a),
            pending = m.unplaced[[f, s, s === 3 ? 0 : r, t].join(',')] || []
          const pre = [
            cnOnly ? CN + ' ' + label : cut || 'Full',
            no,
            F[f],
            S[s],
            f === 2 ? '全部' : diffs[r >> 1],
            f === 2 ? '全部' : types[r % 2],
            ++group,
            T[f][t],
          ]
          for (let j = 0; j < a.length; j++) {
            const e = a[j],
              c = cs[f === 2 ? e : views[r][e]],
              song = songs[c.i]
            const note = cnOnly
              ? '国服推排'
              : seen.has(j)
                ? '实测相邻'
                : pending.includes(e) || pending.includes(a[j + 1])
                  ? '位置待核'
                  : s === 0
                    ? f === 4
                      ? '手录曲名序'
                      : '按曲名分组'
                    : '规则推排'
            const row = [
              ...pre,
              j + 1,
              c.i,
              song.name,
              c.id,
              types[c.b],
              diffs[c.d],
              T[2][c.l],
              c.ds === null ? '' : c.ds / 10,
              song.bpm,
              c.date,
              c.est ? '是' : '否',
              song.pos,
              song.sk,
              note,
            ]
            if (!out.write(line(row))) await once(out, 'drain')
            count++
          }
          out.write(line([...pre, a.length + 1, '', 'RANDOM', ...Array(10).fill(''), '下一组首曲']))
          random++
        }
      }
      out.end()
      await once(out, 'finish')
    }
  console.log(folder, count, random)
  summary.push('- ' + (label || 'Full') + ' · ' + count + ' 行歌曲或谱面，' + random + ' 行 RANDOM。')
}
writeFileSync(root + '/README.md', summary.join('\n') + '\n')

if (!cnOnly) {
  copyFileSync(matrixFile, root + '/matrix.json')
  copyFileSync('data/confirmed.csv', root + '/MaiNavi-Sort-319.csv')
} else {
  const m = buildProfile(base, chinese, { cut: CN })
  const csv = (file: string, rows: (number | string)[][]) =>
    writeFileSync(root + '/' + file + '.csv', '\ufeff' + rows.map(line).join(''))
  const rates = ratingDifferences(base, m)
  csv('ratings', [
    [
      '本地编号',
      '国服 ID',
      '曲名',
      '谱型',
      '难度',
      '原库等级',
      '原库定数',
      '国服等级',
      '国服定数',
      '差异',
    ],
    ...rates.map(({ prev, now }) => [
      now.i,
      m.songs[now.i].cnId!,
      m.songs[now.i].name,
      types[now.b],
      diffs[now.d],
      base.T[2][prev.l],
      prev.ds == null ? '' : (prev.ds / 10).toFixed(1),
      m.T[2][now.l],
      (now.ds! / 10).toFixed(1),
      (prev.ds === null ? '补齐空缺' : '已知定数不同') + (prev.l !== now.l ? '、等级不同' : ''),
    ]),
  ])
  csv('bpm', [
    ['本地编号', '曲名', '原库 BPM', '国服 BPM'],
    ...base.songs.flatMap((s, i) =>
      m.visible![i] && m.songs[i].bpm !== s.bpm ? [[i, s.name, s.bpm, m.songs[i].bpm]] : [],
    ),
  ])
  const rows = new Map(chinese.rows.map((r) => [r.i, r]))
  csv('mask', [
    ['本地编号', '曲名', '国服 ID', '默认范围', '国服版本', '标准谱', 'DX 谱'],
    ...m.songs.map((s, i) => {
      const r = rows.get(i)
      return [
        i,
        s.name,
        s.cnId ?? '',
        m.visible![i]
          ? '收录'
          : r?.optional
            ? '仅水鱼，可选'
            : [1298, 1300].includes(i)
              ? '停用'
              : '不在国服快照',
        r ? m.T[3][s.v] : '',
        ...[0, 1].map((b) => {
          const c = r?.charts.find((x) => x.b === b)
          return c ? (c.locked ? '需解锁' : '收录') : ''
        }),
      ]
    }),
  ])
  const index = (db: Catalog) => new Map(db.cs.map((c) => [10 * c.i + 2 * c.d + c.b, c]))
  const a = index(base),
    b = index(m)
  csv('charts', [
    [
      '本地编号',
      '曲名',
      '谱型',
      '难度',
      '原库等级',
      '原库定数',
      '原库排序日',
      '国服等级',
      '国服定数',
      '国服排序日',
    ],
    ...[...new Set([...a.keys(), ...b.keys()])]
      .sort((a, b) => a - b)
      .map((k) => {
        const x = a.get(k),
          y = b.get(k),
          c = (x ?? y)!
        return [
          c.i,
          m.songs[c.i].name,
          types[c.b],
          diffs[c.d],
          ...[x, y].flatMap((z) =>
            z ? [m.T[2][z.l], z.ds == null ? '' : (z.ds / 10).toFixed(1), z.date] : ['', '', ''],
          ),
        ]
      }),
  ])
}
