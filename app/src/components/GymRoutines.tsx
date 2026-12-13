import { useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import type { GymEntry, Routine } from '../core/types'
import { MAX_ROUTINES, daySets, routineFromDay } from '../core/gym'
import { isValidName, normalizeText, trackerName } from '../core/classify'
import { card, field, primary, secondary } from './gymStyle'

type Props = {
  routines: Routine[]
  log: GymEntry[]
  day: string
  routineDay: string
  onSaveRoutine: (r: Routine) => void
  onDeleteRoutine: (id: string) => void
  onLoad: (r: Routine) => void
  onStatus: (text: string) => void
}

export function GymRoutines({ routines, log, day, routineDay, onSaveRoutine, onDeleteRoutine, onLoad, onStatus }: Props) {
  const [routineName, setRoutineName] = useState('')
  const [routineErr, setRoutineErr] = useState('')
  const routinesRef = useRef<HTMLHeadingElement>(null)
  const sessionSets = daySets(log, day)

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
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-1 pl-3">
              <span className="text-sm"><span className="font-semibold">{r.name}</span> · {r.items.length} {r.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span>
              <span className="flex gap-1 pr-1">
                <button type="button" onClick={() => onLoad(r)} aria-label={`Cargar rutina ${r.name}`} className={`${secondary} px-3`}>Cargar</button>
                <button type="button" onClick={() => deleteRoutine(r)} aria-label={`Borrar rutina ${r.name}`} className={`${secondary} px-3`}>Borrar</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
