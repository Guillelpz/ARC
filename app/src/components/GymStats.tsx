import { useMemo } from 'react'
import type { Exercise, GymEntry, WeightUnit } from '../core/types'
import { fmtSet, fmtWeight, fromKg, groupVolume, liveSets, records, weeklyBest1rm } from '../core/gym'
import { shortDate } from '../core/stats'
import { card } from './gymStyle'

// ponytail: tres tarjetas exportadas por separado para conservar el orden de GymView (la sesión va entre Progreso y Volumen).
const int = (kg: number, u: WeightUnit) => `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }).format(Math.round(fromKg(kg, u)))} ${u}`

type Sel = { log: GymEntry[]; sel: string; name: string; kind: Exercise['kind']; unit: WeightUnit }

export function GymRecords({ log, sel, name, kind, unit }: Sel) {
  const recs = records(liveSets(log).filter(s => s.exerciseId === sel))
  return (
    <section aria-labelledby="gym-records" className={card}>
      <h2 id="gym-records" className="text-base font-semibold">Récords · {name}</h2>
      {recs.mostReps === null ? <p className="text-sm text-hero-muted">Aún no hay series de este ejercicio.</p> : (
        <dl className="flex flex-col gap-2 text-sm">
          {recs.maxWeight && <div className="flex justify-between gap-3"><dt>Peso máximo</dt><dd className="font-semibold tabular-nums">{fmtSet(recs.maxWeight, unit, kind)}</dd></div>}
          {recs.best1rm && (
            <div className="flex justify-between gap-3">
              <dt className="flex flex-col">1RM estimado<span className="text-xs font-normal text-hero-muted">Epley, series de hasta 12 repeticiones</span></dt>
              <dd className="font-semibold tabular-nums">≈ {fmtWeight(fromKg(recs.best1rm.kg, unit), unit)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3"><dt>Más repeticiones</dt><dd className="font-semibold tabular-nums">{fmtSet(recs.mostReps, unit, kind)}</dd></div>
        </dl>
      )}
    </section>
  )
}

export function GymProgress({ log, sel, name, unit, today }: Omit<Sel, 'kind'> & { today: string }) {
  const progress = useMemo(() => weeklyBest1rm(log, sel, today), [log, sel, today])
  const withData = progress.flatMap(w => (w.kg === null ? [] : [w.kg]))
  const pMin = Math.min(...withData), pMax = Math.max(...withData)
  const px = (i: number) => 6 + i * (88 / (progress.length - 1))
  const py = (kg: number) => (pMax === pMin ? 20 : 34 - ((kg - pMin) / (pMax - pMin)) * 28)
  const runs: string[] = [] // tramos de semanas consecutivas con dato; los huecos cortan la línea
  progress.forEach((w, i) => {
    if (w.kg === null) return
    const pt = `${px(i).toFixed(1)},${py(w.kg).toFixed(1)}`
    if (i > 0 && progress[i - 1].kg !== null) runs[runs.length - 1] += ` ${pt}`; else runs.push(pt)
  })
  return (
    <section aria-labelledby="gym-progress" className={card}>
      <h2 id="gym-progress" className="text-base font-semibold">Progreso · {name}</h2>
      {withData.length === 0 ? <p className="text-sm text-hero-muted">Aún no hay datos para el progreso: cuenta el 1RM estimado de series con peso y de hasta 12 repeticiones.</p> : (
        <>
          <svg viewBox="0 0 100 40" className="h-24 w-full text-hero" aria-hidden>
            {runs.filter(r => r.includes(' ')).map(r => <polyline key={r} points={r} fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" strokeLinecap="round" />)}
            {progress.map((w, i) => w.kg === null ? null
              : <circle key={w.monday} cx={px(i)} cy={py(w.kg)} r="1.6" stroke="currentColor" strokeWidth="1" fill={w.current ? 'none' : 'currentColor'} />)}
          </svg>
          <p className="text-sm font-semibold tabular-nums">Mejor del periodo: ≈ {fmtWeight(fromKg(pMax, unit), unit)}</p>
          <p className="text-xs text-hero-muted">Mejor 1RM estimado por semana (Epley)</p>
          <ul className="sr-only">
            {progress.map(w => <li key={w.monday}>{`Semana del ${shortDate(w.monday)}${w.current ? ' (en curso)' : ''}: ${w.kg === null ? 'sin datos' : `≈ ${fmtWeight(fromKg(w.kg, unit), unit)}`}`}</li>)}
          </ul>
        </>
      )}
    </section>
  )
}

export function GymVolume({ log, exercises, unit, today }: { log: GymEntry[]; exercises: Exercise[]; unit: WeightUnit; today: string }) {
  const volume = useMemo(() => groupVolume(log, exercises, today).filter(v => v.sets > 0 || v.prevSets > 0), [log, exercises, today])
  const maxSets = Math.max(1, ...volume.map(v => v.sets))
  return (
    <section aria-labelledby="gym-volume" className={card}>
      <h2 id="gym-volume" className="text-base font-semibold">Volumen semanal</h2>
      {volume.length === 0 ? <p className="text-sm text-hero-muted">Aún no hay series esta semana.</p> : (
        <ul className="flex flex-col gap-3">
          {volume.map(v => (
            <li key={v.group} className="flex flex-col gap-1">
              <span className="text-sm font-semibold tabular-nums">{`${v.label} · ${v.sets} ${v.sets === 1 ? 'serie' : 'series'} · ${int(v.kg, unit)}`}</span>
              <span className="h-2 w-full overflow-hidden rounded-full bg-hero-border" aria-hidden><span className="block h-full rounded-full bg-hero" style={{ width: `${(v.sets / maxSets) * 100}%` }} /></span>
              <span className="text-xs text-hero-muted tabular-nums">{`semana anterior hasta hoy: ${v.prevSets} ${v.prevSets === 1 ? 'serie' : 'series'} · ${int(v.prevKg, unit)}`}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-hero-muted">El volumen es peso × repeticiones; el peso corporal sin lastre cuenta solo como serie.</p>
    </section>
  )
}
