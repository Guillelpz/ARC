import type { Classification, Tracker, TrackerDraft, TrackerEdit } from './types'

export const normalizeText = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export const HERO_WORDS = ['meditar', 'meditacion', 'yoga', 'correr', 'running', 'caminar', 'andar', 'nadar', 'bici',
  'entrenar', 'gym', 'gimnasio', 'estirar', 'leer', 'lectura', 'estudiar', 'idiomas', 'dormir', 'agua', 'fruta',
  'verdura', 'cocinar', 'ordenar', 'limpiar', 'voluntariado']
export const VILLAIN_WORDS = ['pizza', 'burger', 'hamburguesa', 'cerveza', 'birra', 'vino', 'copa', 'alcohol', 'fumar',
  'tabaco', 'chuches', 'azucar', 'dulces', 'comida rapida', 'fritos', 'scroll', 'tiktok', 'procrastinar', 'trasnochar']
// ponytail: palabras clave por inicio de palabra; classify() es el respaldo de classifyAI() (haiku.ts) y el oráculo del selfcheck

export const TYPE_DEFAULTS = {
  count: { unit: 'unidades', increment: 1, xpPerUnit: 20 },
  distance: { unit: 'km', increment: 5, xpPerUnit: 5 },
  duration: { unit: 'min', increment: 30, xpPerUnit: 1 },
  custom: { unit: '', increment: 1, xpPerUnit: 10 }, // unidad la escribe el usuario; la IA puede proponerlo en la captura por voz
} as const
export const isValidUnit = (u: string): boolean => u.trim().length >= 1 && u.trim().length <= 20

export function classify(text: string): Classification {
  const n = normalizeText(text)
  const hero = HERO_WORDS.filter(w => new RegExp('\\b' + w).test(n))
  const villain = VILLAIN_WORDS.filter(w => new RegExp('\\b' + w).test(n))
  const m = n.match(/\b[0-5]\s*am\b/) ?? n.match(/\bmadrugada\b/)
  if (m) villain.push(m[0])
  const type: Tracker['type'] = /(\d|\b)km\b/.test(n) ? 'distance' : /(\d|\b)(min|minutos?|horas?)\b/.test(n) ? 'duration' : 'count'
  const base = { type, ...TYPE_DEFAULTS[type] }
  if (hero.length === villain.length) return { branch: 'hero', confidence: 'baja', reasons: [], reason: 'Sin pistas claras: elige tú', ...base }
  const heroWins = hero.length > villain.length
  const [win, lose] = heroWins ? [hero, villain] : [villain, hero]
  return {
    branch: heroWins ? 'hero' : 'villain',
    confidence: win.length >= 2 && lose.length === 0 ? 'alta' : 'media',
    reasons: win,
    reason: 'Detectado: ' + win.map(r => `«${r}»`).join(', '),
    ...base,
  }
}

export const BRANCHES = ['hero', 'villain'] as const
export const CONFIDENCES = ['alta', 'media', 'baja'] as const
export const TYPES = ['count', 'distance', 'duration'] as const
const oneOf = <T extends string>(v: unknown, xs: readonly T[]): v is T => xs.includes(v as T)

// Valida la respuesta de Haiku; null si algo no encaja
export function classificationFromAI(v: unknown, ids: string[]): Classification | null {
  const o = v as Record<string, unknown> | null
  if (!o || !oneOf(o.branch, BRANCHES) || !oneOf(o.confidence, CONFIDENCES) || !oneOf(o.type, TYPES)
    || typeof o.reason !== 'string' || !o.reason.trim() || !oneOf(o.matchId, [...ids, 'none'])) return null
  return {
    branch: o.branch, confidence: o.confidence, reasons: [], reason: o.reason.trim().slice(0, 120), type: o.type,
    ...TYPE_DEFAULTS[o.type], matchId: o.matchId === 'none' ? undefined : o.matchId,
  }
}

export const trackerName =(text: string): string => {
  const s = text.trim().replace(/\s+/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export const isValidName = (text: string): boolean => text.trim().length >= 2 && text.trim().length <= 40
export const isDuplicateName = (text: string, trackers: Tracker[]): boolean =>
  trackers.some(t => normalizeText(t.name) === normalizeText(text))
export const clampXp = (n: number): number => Math.min(50, Math.max(1, Math.round(n) || 1))

export function createTracker(d: TrackerDraft, id: string): Tracker {
  const { increment } = TYPE_DEFAULTS[d.type]
  const unit = d.type === 'custom' ? (d.unit ?? '').trim().replace(/\s+/g, ' ') || 'unidades' : TYPE_DEFAULTS[d.type].unit
  return {
    id, name: d.name, branch: d.branch, type: d.type, unit, increment, xpPerUnit: clampXp(d.xpPerUnit),
    buttonLabel: buttonLabel(unit, increment), custom: true,
  }
}
export const buttonLabel = (unit: string, increment: number) =>
  unit === 'unidades' && increment === 1 ? '+1' : `+${increment} ${unit}`

// Edición de una actividad propia: no toca id, rama, tipo, unidad ni xpPerUnit (no cambia XP pasada).
export function editTracker(t: Tracker, e: TrackerEdit): Tracker {
  if (!t.custom) return t
  const increment = Math.max(1, Math.round(e.increment) || 1)
  const next: Tracker = { ...t, name: trackerName(e.name), increment, buttonLabel: buttonLabel(t.unit, increment) }
  if (t.branch === 'hero' && e.weeklyGoal !== null && Number.isFinite(e.weeklyGoal) && e.weeklyGoal >= 1) next.weeklyGoal = Math.round(e.weeklyGoal)
  else delete next.weeklyGoal
  if (e.weeklyLimit !== undefined) {
    if (t.branch === 'villain' && e.weeklyLimit !== null && Number.isFinite(e.weeklyLimit) && e.weeklyLimit >= 1) next.weeklyLimit = Math.round(e.weeklyLimit)
    else delete next.weeklyLimit
  }
  if (t.branch === 'hero') delete next.weeklyLimit // una HERO nunca lleva límite
  return next
}

// sinónimos de las misiones base (nombres en inglés) para detectar "parecidas"
const ALIASES: Record<string, string> = {
  gym: 'gimnasio pesas entrenar entrene', bjj: 'jiujitsu jiu grappling', running: 'correr carrera trotar run ran corri corrido',
  reading: 'leer lectura libro read leido lei leyendo book', beer: 'cerveza birra cana beers cervezas', burgers: 'hamburguesa burger',
}
const words = (s: string) => normalizeText(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3)
// distancia de Levenshtein (inserción/borrado/sustitución)
const editDistance = (a: string, b: string): number => {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
// prefijo común, o una errata (burguer≈burger) si ambas palabras tienen ≥4 letras; 2 erratas desde 8
const wordsMatch = (w: string, x: string) =>
  w.startsWith(x) || x.startsWith(w) ||
  (Math.min(w.length, x.length) >= 4 && editDistance(w, x) <= (Math.min(w.length, x.length) >= 8 ? 2 : 1))
// ponytail: prefijo + erratas por palabra (≥3 letras); embeddings/IA si da falsos positivos
export function findSimilar(text: string, trackers: Tracker[]): Tracker | undefined {
  const ws = words(text)
  return trackers.find(t => {
    const tw = words(`${t.name} ${ALIASES[t.id] ?? ''}`)
    return ws.some(w => tw.some(x => wordsMatch(w, x)))
  })
}

export const STOPWORDS: ReadonlySet<string> = new Set(('de del la las el los lo al y o con en por para mi mis me se que he ha has hoy esta este un una unos unas hice hecho hacer fui ir estuve tome tomar comi comer bebi beber ' +
  'the of a an and or with in on at for to my i today this some did do done had have has ate eat eaten drank drink went go was been made make got took take just').split(' '))

// Hábito activo al que se refiere una frase. `norm` es la frase ya normalizada (captureNorm); `skip` = palabras de unidad que no cuentan.
// Puntuación por palabra: 3 exacta, 2 prefijo, 1 errata. Gana la mayor; empate: la palabra que sale antes; después, el orden de `trackers`.
// ponytail: palabra a palabra, sin pesos por frecuencia; si hay falsos positivos se quita la puntuación por errata.
export function matchTracker(norm: string, trackers: Tracker[], skip: ReadonlySet<string> = new Set()): Tracker | undefined {
  const ws = normalizeText(norm).split(/[^a-z0-9]+/).map((w, i) => ({ w, i }))
    .filter(({ w }) => w.length >= 3 && !/^\d+$/.test(w) && !skip.has(w) && !STOPWORDS.has(w))
  let best: { t: Tracker; score: number; pos: number } | undefined
  for (const t of trackers) {
    const tw = words(`${t.name} ${ALIASES[t.id] ?? ''}`).filter(x => !STOPWORDS.has(x))
    let score = 0, pos = 0
    for (const { w, i } of ws) {
      for (const x of tw) {
        const s = w === x ? 3 : (w.startsWith(x) || x.startsWith(w)) ? 2 : wordsMatch(w, x) ? 1 : 0
        if (s > score || (s === score && s > 0 && i < pos)) { score = s; pos = i }
      }
    }
    if (score > 0 && (!best || score > best.score || (score === best.score && pos < best.pos))) best = { t, score, pos }
  }
  return best?.t
}

// Hábitos con coincidencia exacta de palabra (nombre o ALIASES). Es la puntuación 3 de matchTracker.
export function exactHits(norm: string, trackers: Tracker[], skip: ReadonlySet<string> = new Set()): Tracker[] {
  const ws = normalizeText(norm).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !/^d+$/.test(w) && !skip.has(w) && !STOPWORDS.has(w))
  return trackers.filter(t => words(`${t.name} ${ALIASES[t.id] ?? ''}`).filter(x => !STOPWORDS.has(x)).some(x => ws.includes(x)))
}
// Coincidencia exacta y única: si hay dos, undefined.
// Palabras (≥ 3 letras) del nombre y los alias de un hábito
export const trackerWords = (t: Tracker): string[] => words(`${t.name} ${ALIASES[t.id] ?? ''}`)
export function exactTracker(norm: string, trackers: Tracker[], skip: ReadonlySet<string> = new Set()): Tracker | undefined {
  const hits = exactHits(norm, trackers, skip)
  return hits.length === 1 ? hits[0] : undefined
}
