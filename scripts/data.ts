import { readFileSync } from 'node:fs'
import type { Catalog } from '../src/model.ts'
export interface Legacy {
  catalog: {
    id: number
    title: string
    kana: string
    artist: string
    bpm: number
    genre: string
    titleGroup: string
    version: string
    date: string
  }[]
  charts: {
    id: number
    songId: number
    type: string
    difficulty: string
    lv: string
    date: string
    estimatedDate: boolean
    rank: string
  }[]
  tabOrder: Record<string, string[]>
  chartTabs: string[]
  chartOrders: { sort: string; tab: string; chartIds: number[] }[]
  orders: { filter: string; sort: string; tab: string; ids: number[] }[]
  project: { recorded: Record<string, number[]> }
}
export type Metadata = Omit<Catalog, 'songs' | 'cs' | 'T' | 'O' | 'views' | 'published'> & {
  sortKey: Record<number, { sk: number; extra: string }>
  rating: Record<number, number | null>
}
export function read<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8'))
}
export const matrixFile = 'src/matrix.json'
export const legacyFile = 'data/legacy.json'
