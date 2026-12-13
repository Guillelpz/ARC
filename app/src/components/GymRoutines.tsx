import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CircleAlert } from 'lucide-react'
import type { Exercise, GymEntry, Routine } from '../core/types'
import { MAX_ROUTINES, MAX_ROUTINE_SETS, checkRoutine, daySets, exerciseName, routineFromDay } from '../core/gym'
import type { RoutineProblem } from '../core/gym'
import { isValidName, normalizeText, trackerName } from '../core/classify'
import { card, field, primary, secondary } from './gymStyle'

type Props = {
  routines: Routine[]
  log: GymEntry[]
  day: string
  routineDay: string
  exercises: Exercise[] // los propios, para exerciseName
  active: Exercise[]
  onSaveRoutine: (r: Routine) => void
  onDeleteRoutine: (id: string) => void
  onLoad: (r: Routine) => void
  onStatus: (text: string) => void
}

const PROBLEM: Record<RoutineProblem, string> = {
  name: 'El nombre debe tener entre 2 y 40 caracteres.',
  dup: 'Ya tienes una rutina con ese nombre.',
  empty: 'Deja al menos un ejercicio; si no, borra la rutina.',
  items: 'Revisa los ejercicios: de 1 a 10 series cada uno.',
}
const iconBtn = `${secondary} min-w-11 px-0`

export function GymRoutines({ routines, log, day, routineDay, exercises, active, onSaveRoutine, onDeleteRoutine, onLoad, onStatus }: Props) {
  const [routineName, setRoutineName] = useState('')
  const [routineErr, setRoutineErr] = useState('')
  const routinesRef = useRef<HTMLHeadingElement>(null)
  const sessionSets = daySets(log, day)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ name: string; items: Routine['items'] }>({ name: '', items: [] })
  const [editErr, setEditErr] = useState<RoutineProblem | null>(null)
  const editRef = useRef<HTMLHeadingElement>(null)
  const editing = routines.find(r => r.id === editingId) // si se borra en otra pestaña, el editor se cierra solo

  const startEdit = (r: Routine) => {
    setEditingId(r.id); setDraft({ name: r.name, items: r.items.map(i => ({ ...i })) }); setEditErr(null)
    setTimeout(() => editRef.current?.focus(), 0)
  }
  const patch = (i: number, f: (it: Routine['items'][number]) => Routine['items'][number]) => setDraft(d => ({ ...d, items: d.items.map((x, k) => (k === i ? f(x) : x)) }))
  const move = (i: number, dir: -1 | 1) => setDraft(d => {
    const items = [...d.items]; [items[i], items[i + dir]] = [items[i + dir], items[i]]
    return { ...d, items }
  })
  const closeEdit = () => { setEditingId(null); setTimeout(() => routinesRef.current?.focus(), 0) }
  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const next: Routine = { id: editing.id, name: trackerName(draft.name), items: draft.items }
    const p = checkRoutine(next, routines)
    if (p) return setEditErr(p)
    onSaveRoutine(next); onStatus(`Rutina ${next.name} actualizada.`); closeEdit()
  }

  const saveRoutine = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidName(routineName)) return setRoutineErr('El nombre debe tener entre 2 y 40 caracteres.')
    if (routines.some(r => normalizeText(r.name) === normalizeText(routineName))) return setRoutineErr('Ya tienes una rutina con ese nombre.')
    if (routines.length >= MAX_ROUTINES) return setRoutineErr(`Has llegado al máximo de ${MAX_ROUTINES} rutinas: borra alguna para guardar otra.`)
    const r = routineFromDay(log, day, trackerName(routineName), `routine-${crypto.randomUUID()}`)
    if (!r) return
    onSaveRoutine(r)
    setRoutineName(''); setRoutineErr(''); onStatus(`Rutina ${r.name} guardada.`)
  }
  const deleteRoutine = (r: Routine) => {
    if (!window.confirm(`¿Borrar la rutina «${r.name}»? Tus series no cambian.`)) return
    onDeleteRoutine(r.id)
    onStatus(`Rutina ${r.name} borrada.`)
    routinesRef.current?.focus()
  }

  return (
    <section aria-labelledby="gym-routines" className={card}>
      <h2 id="gym-routines" ref={routinesRef} tabIndex={-1} className="text-base font-semibold outline-hero focus-visible:outline-2">Rutinas</h2>
      <form onSubmit={saveRoutine} className="flex flex-col gap-3" noValidate>
        <h3 className="text-sm font-semibold">Guardar la sesión de {routineDay} como rutina</h3>
        <label className="flex flex-col gap-1 text-xs font-medium">Nombre de la rutina
          <input value={routineName} onChange={e => setRoutineName(e.target.value)} maxLength={40} autoComplete="off" aria-invalid={!!routineErr}
            aria-describedby={routineErr ? 'gym-routine-err' : undefined} className={field} />
        </label>
        {routineErr && <p id="gym-routine-err" className="flex items-center gap-2 text-sm text-hero-text"><CircleAlert className="size-4 shrink-0" aria-hidden />{routineErr}</p>}
        <button type="submit" disabled={sessionSets.length === 0} aria-describedby={sessionSets.length === 0 ? 'gym-routine-help' : undefined} className={primary}>Guardar rutina</button>
        {sessionSets.length === 0 && <p id="gym-routine-help" className="text-xs text-hero-muted">Registra alguna serie en este día para guardarla como rutina.</p>}
      </form>
      {routines.length === 0 ? <p className="text-sm text-hero-muted">Aún no tienes rutinas.</p> : (
        <ul className="divide-y divide-hero-border rounded-lg border border-hero-border">
          {routines.map(r => (
            <li key={r.id} className="flex flex-col gap-2 py-1 pl-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm"><span className="font-semibold">{r.name}</span> · {r.items.length} {r.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span>
                <span className="flex gap-1 pr-1">
                  <button type="button" onClick={() => onLoad(r)} aria-label={`Cargar rutina ${r.name}`} className={`${secondary} px-3`}>Cargar</button>
                  <button type="button" onClick={() => startEdit(r)} aria-label={`Editar rutina ${r.name}`} className={`${secondary} px-3`}>Editar</button>
                  <button type="button" onClick={() => deleteRoutine(r)} aria-label={`Borrar rutina ${r.name}`} className={`${secondary} px-3`}>Borrar</button>
                </span>
              </div>
              {editing?.id === r.id && (
                <form onSubmit={saveEdit} className="flex flex-col gap-3 pr-3 pb-2" noValidate>
                  <h3 ref={editRef} tabIndex={-1} className="text-sm font-semibold outline-hero focus-visible:outline-2">Editar rutina</h3>
                  <label className="flex flex-col gap-1 text-xs font-medium">Renombrar rutina
                    <input value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} maxLength={40} autoComplete="off" aria-invalid={!!editErr}
                      aria-describedby={editErr ? 'gym-routine-edit-err' : undefined} className={field} />
                  </label>
                  <ol className="flex flex-col gap-2">
                    {draft.items.map((it, i) => {
                      const nm = exerciseName(it.exerciseId, exercises)
                      return (
                        <li key={it.exerciseId} className="flex flex-col gap-1">
                          <span className="text-sm font-semibold">{nm}{!active.some(x => x.id === it.exerciseId) && <span className="font-normal text-hero-muted"> (no disponible)</span>}</span>
                          <div className="flex flex-wrap items-center gap-1">
                            <button type="button" onClick={() => patch(i, x => ({ ...x, sets: x.sets - 1 }))} disabled={it.sets <= 1} aria-label={`Menos series de ${nm}`} className={iconBtn}>−</button>
                            <span className="min-w-16 text-center text-sm tabular-nums">{it.sets === 1 ? '1 serie' : `${it.sets} series`}</span>
                            <button type="button" onClick={() => patch(i, x => ({ ...x, sets: x.sets + 1 }))} disabled={it.sets >= MAX_ROUTINE_SETS} aria-label={`Más series de ${nm}`} className={iconBtn}>+</button>
                            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${nm}`} className={iconBtn}><ArrowUp className="size-4" aria-hidden /></button>
                            <button type="button" onClick={() => move(i, 1)} disabled={i === draft.items.length - 1} aria-label={`Bajar ${nm}`} className={iconBtn}><ArrowDown className="size-4" aria-hidden /></button>
                            <button type="button" onClick={() => setDraft(d => ({ ...d, items: d.items.filter((_, k) => k !== i) }))} disabled={draft.items.length <= 1} aria-label={`Quitar ${nm}`} className={`${secondary} px-3`}>Quitar</button>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                  {editErr && <p id="gym-routine-edit-err" className="flex items-center gap-2 text-sm text-hero-text"><CircleAlert className="size-4 shrink-0" aria-hidden />{PROBLEM[editErr]}</p>}
                  <div className="grid grid-cols-2 gap-3">
                    <button type="submit" className={primary}>Guardar cambios</button>
                    <button type="button" onClick={closeEdit} className={secondary}>Cancelar</button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
