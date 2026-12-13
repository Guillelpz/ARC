# TECH_SPEC — Ciclo 41: rutinas de Gym editables y «Escribir a mano» con Haiku

## 1. Resumen

- **P40.4 (Gym):** «Editar» en cada rutina (renombrar con nombre único, quitar ejercicios, cambiar series objetivo y subir/bajar), validado por un helper puro `checkRoutine` (GY24). Se parte `GymView.tsx` (415 líneas) sin cambiar textos ni roles. Cuando un «−» o un «Deshacer» de la sesión de Gym la repone porque ese día hay series, se avisa: «Hay series ese día: la sesión se mantiene.»
- **P40.5 (IA, D2 = a):** `classifyAI` pasa a `core/haiku.ts` y usa `postHaiku` (`claude-haiku-5-5`, 8 s) con la clave del dispositivo, que `App` le pasa como parámetro. Se eliminan el proxy de dev (`/api/claude`), `__AI_PROXY__` y la lectura de `ANTHROPIC_API_KEY`. Aviso de privacidad propio, una sola vez. Sin clave, sin conexión o ante cualquier fallo: `classify()` + `findSimilar`, como hoy.
- **Fuera del ciclo:** crear rutinas desde cero, P24.6 y P24.9, avisos al reponer la Dieta, endpoint propio (P13.4) y cualquier cambio en la confirmación manual de rama/tipo/unidad/XP.
- Sin dependencias nuevas, sin cambios de formato persistido que necesiten migración y sin cambios en asserts existentes.

## 2. Decisiones técnicas

| Tema | Decisión | Por qué |
|---|---|---|
| Validación de rutinas | Un helper puro `checkRoutine(r, routines)` en `gym.ts`, que devuelve el primer problema o `null`. | Lo pidió el evaluador (GY24). La UI solo traduce el código a un texto. |
| Guardar la rutina editada | Se guarda con el mismo `id`. `saveRoutine` de `App` pasa a hacer upsert por id. | La fusión por id ya resuelve los conflictos: gana la versión local y se avisa (ciclo 25). |
| Series objetivo | Botones −/+ (de 1 a 10), sin campo de texto. | Así no hay que parsear nada y es imposible salirse del rango. |
| Quitar el último ejercicio | El botón «Quitar» se desactiva cuando solo queda uno. `checkRoutine` mantiene la comprobación `'empty'` como guarda. | Una rutina vacía no es válida (`readRoutine` la descarta). Para quitarla está «Borrar». |
| Partir `GymView` | `gymStyle.ts` (clases compartidas), `GymStats.tsx` (Récords, Progreso y Volumen) y `GymRoutines.tsx` (tarjeta Rutinas y editor). El panel «Rutina: X» cargada y el `role="status"` se quedan en `GymView`. | Con eso `GymView` baja a unas 240 líneas. Se mantiene un único `role="status"` en la pantalla. |
| Aviso al reponer | Estado `kept` en `App`, puesto en `add()` cuando el tracker `gym` recibe un `extra` de `ensureAuto`. Para lectores de pantalla va en el `role="status"` global (`liveText(...) \|\| KEPT_TEXT`). Para la vista, una línea en la tarjeta Gym de Misiones HERO durante 3,2 s. | `liveText` es `sr-only` y el problema era visual. Ver §3. |
| Dónde vive `classifyAI` | Se mueve a `haiku.ts`. La validación pura `classificationFromAI` va a `classify.ts`. | `classify.ts → haiku.ts → capture.ts → classify.ts` sería un import circular. Además, `haiku.ts` ya reúne todas las llamadas a Haiku. |
| Esquema de Haiku en el formulario | Se mantiene el actual (`branch`, `confidence`, `type`, `reason`, `matchId`). Unidad y XP/unidad salen de `TYPE_DEFAULTS`, como hoy. | La propuesta mencionaba unidad y XP, pero el usuario las confirma a mano y `custom` no lo propone la IA. Así no cambia nada en el formulario. |
| Dónde se guarda que se ha aceptado el aviso | Un campo nuevo `manual?: string` (ISO) en `FoodPrivacy` (`life-rpg-food-privacy-v1`). | Esa clave ya agrupa avisos de privacidad tipo I2 y ya está fuera de copias, fusión, `backupCurrent`, «Recuperar» y «Borrar todo». Los lectores antiguos ignoran el campo. El nombre de la clave no se cambia (decisión vigente). |
| Rechazar el aviso | Dos botones: «Entendido» (acepta y analiza con Haiku) y «Sin IA» (analiza con la heurística, sin aceptar el aviso). | Sin la segunda salida, no se podría crear una misión sin aceptar ni borrar la clave. |
| Sin conexión | `App` pasa `online = navigator.onLine !== false`. Sin conexión no hay llamada. | Es el mismo patrón que `interpretGym` y `interpretCapture`. |
| Texto enviado | `clean()` (sin `<` ni `>`) y recorte a `VOICE_MAX_CHARS` del texto y de los nombres. El campo ya limita el texto a 60 caracteres. | Es el mismo saneamiento que el resto de prompts. |

## 3. Decisiones que requieren aprobación

- **A1. Aviso visible en la tarjeta Gym, además del `liveText`.** P40.4 decía «aviso en `liveText`», pero ese texto solo lo oyen los lectores de pantalla y el problema era que el usuario no ve por qué la sesión no se quita. **Recomendación: sí** (una línea `text-xs` en la tarjeta Gym de Misiones HERO durante 3,2 s). Si se rechaza, en T4 se quita la prop `note` de `TrackerCard` y queda solo el `liveText`.

No hay más. D2 ya cubre el uso de Haiku y la eliminación del proxy.

## 4. Impacto en el código

**Nuevos**
- `app/src/components/gymStyle.ts`: `card`, `field`, `btnBase`, `primary` y `secondary`, movidos tal cual desde `GymView.tsx`.
- `app/src/components/GymStats.tsx`: tarjetas «Récords · X», «Progreso · X» y «Volumen semanal» (cálculos y SVG movidos tal cual).
- `app/src/components/GymRoutines.tsx`: tarjeta «Rutinas» (guardar desde el día, lista con Cargar/Editar/Borrar y editor en línea).

**Modificados**
- `app/src/core/gym.ts`: `checkRoutine` y `RoutineProblem`.
- `app/src/core/classify.ts`: se quitan `AI_SYSTEM`, `aiSchema`, `__AI_PROXY__` y `classifyAI`. Se añade `classificationFromAI`. Los `BRANCHES`, `CONFIDENCES` y `TYPES` se exportan si `haiku.ts` los necesita.
- `app/src/core/haiku.ts`: `CLASSIFY_SYSTEM` (el texto de `AI_SYSTEM`, sin cambios), `classifySchema`, `classifyPrompt` y `classifyAI`. Se elimina el `ponytail:` de la línea 92.
- `app/src/core/storage.ts`: `FoodPrivacy` admite `manual`, y `loadFoodPrivacy` lo lee.
- `app/src/core/selfcheck.ts`: GY24, AI1 y AI2.
- `app/src/core/haiku.test.ts` y `storage.test.ts`: casos nuevos.
- `app/src/components/GymView.tsx`: usa los tres archivos nuevos.
- `app/src/components/UnknownView.tsx`: recibe `onClassify` y `ai`, y muestra el aviso.
- `app/src/components/TrackerCard.tsx` y `MissionsView.tsx`: prop `note` y prop `kept`.
- `app/src/components/liveText.ts`: `KEPT_TEXT`.
- `app/src/App.tsx`: upsert en `saveRoutine`, estado `kept`, `onClassify`, `ackFood('manual')`.
- `app/vite.config.ts`: fuera el proxy, la `key` y `__AI_PROXY__`.
- `app/src/App.test.tsx` y `a11y.test.tsx`: casos nuevos.
- Docs: `CLAUDE.md`, `AGENTS.md`, `docs/ESTADO-ACTUAL.md`, `docs/DEPLOY.md` y `app/README.md`.

## 5. Modelos de datos

```ts
// gym.ts
export type RoutineProblem = 'name' | 'dup' | 'empty' | 'items'

// storage.ts (opcional y compatible: no necesita migración)
export type FoodPrivacy = { off?: string; label?: string; manual?: string } // manual: aviso de «Escribir a mano» con Haiku

// App.tsx (estado de UI, no se persiste)
const [kept, setKept] = useState<{ trackerId: string; key: string } | null>(null)
```

`Routine` y `RoutineItem` no cambian.

## 6. Persistencia y migración

- **Rutinas:** el formato de `life-rpg-gym-v1` no cambia. La rutina editada sustituye a la anterior en `routines` con el mismo `id` y se valida al leer con `readRoutine`, como hoy. Con una copia antigua, la fusión mantiene la versión local y la lista en conflictos (GY20, sin cambios).
- **Aviso:** `life-rpg-food-privacy-v1` gana el campo `manual`. `loadFoodPrivacy` lo conserva solo si es string. Un valor corrupto da `{}`, como hoy, y el único efecto es que el aviso vuelve a salir. La clave sigue fuera de copias, fusión, `backupCurrent`, «Recuperar» y «Borrar todo».
- **Clave de Anthropic:** sin cambios (`loadAiKey` se lee en `App` en el momento de usarla).
- **Dev:** `app/.env.local` con `ANTHROPIC_API_KEY` deja de leerse. No hay datos de usuario implicados.

## 7. Lógica de dominio

### 7.1 `checkRoutine` (gym.ts)

```ts
// Primer problema de una rutina editada; null si es válida. `routines` puede incluirla (se ignora la de su mismo id).
export function checkRoutine(r: Routine, routines: Routine[]): RoutineProblem | null
```

Se comprueba en este orden:
1. `!isValidName(r.name)` → `'name'` (2-40 caracteres, `isValidName` de `classify.ts`).
2. Otra rutina (con `id` distinto) tiene el mismo `normalizeText(name)` → `'dup'`. No distingue acentos ni mayúsculas.
3. `r.items.length === 0` → `'empty'`.
4. Más de `MAX_ROUTINE_ITEMS` ítems, un `exerciseId` repetido o algún `sets` que no sea un entero de 1 a `MAX_ROUTINE_SETS` → `'items'`.

`gym.ts` importa `isValidName` y `normalizeText` de `classify.ts`. No crea ciclo, porque `classify.ts` solo importa tipos.

### 7.2 Upsert de la rutina (App.tsx)

```ts
const saveRoutine = (r: Routine) => setGym(g => {
  const rs = g.routines ?? []
  return { ...g, routines: rs.some(x => x.id === r.id) ? rs.map(x => (x.id === r.id ? r : x)) : [...rs, r] }
})
```

### 7.3 Aviso al reponer (App.tsx)

- En `add()`, después de calcular `extra`: `if (t.id === GYM_TRACKER && amount < 0 && extra.length) setKept({ trackerId: t.id, key: ev.id })`. Cubre el «−» y el deshacer de una sesión, tanto manual como automática (`gym-auto-<día>`). En ambos casos el neto es 0 y `push` no pone `gain` ni `toast`.
- Un `useEffect` limpia `kept` a los 3200 ms, igual que `overtake`.
- `liveText.ts` exporta `export const KEPT_TEXT = 'Hay series ese día: la sesión se mantiene.'`.
- Línea 501 de `App.tsx`: `{saveFailed ? SAVE_FAIL_TEXT : liveText(toast, overtake) || (kept ? KEPT_TEXT : '')}`.
- `reset`, `importData`, `mergeData` y `restore` hacen `setKept(null)` junto a `setGain(null)`.

### 7.4 `classifyAI` con la clave (haiku.ts y classify.ts)

```ts
// classify.ts: valida la respuesta de Haiku; null si algo no encaja
export function classificationFromAI(v: unknown, ids: string[]): Classification | null
// branch, confidence y type dentro de sus enums; reason es un string no vacío tras trim; matchId dentro de [...ids, 'none'].
// Si todo es válido: { branch, confidence, reasons: [], reason: reason.trim().slice(0, 120), type, ...TYPE_DEFAULTS[type], matchId: matchId === 'none' ? undefined : matchId }
// (es la misma validación que hoy hace classifyAI en las líneas 85-90)

// haiku.ts
export const CLASSIFY_SYSTEM = `…` // el texto de AI_SYSTEM, sin cambios
export const classifySchema = (ids: string[]) => ({ /* el aiSchema actual */ })
export const classifyPrompt = (text: string, trackers: Tracker[]): string =>
  `<existentes>\n${trackers.map(t => `${t.id}: ${clean(t.name)}`).join('\n')}\n</existentes>\n<actividad>${clean(text.slice(0, VOICE_MAX_CHARS))}</actividad>`

// Sin clave, sin conexión o ante cualquier fallo → heurística (classify + findSimilar), como hoy. Nunca lanza.
export async function classifyAI(text: string, trackers: Tracker[], key: string | null, online: boolean, fetchImpl?: typeof fetch): Promise<Classification> {
  const fallback = (): Classification => ({ ...classify(text), matchId: findSimilar(text, trackers)?.id })
  if (!key || !online) return fallback()
  const ids = trackers.map(t => t.id)
  const r = await postHaiku({ system: CLASSIFY_SYSTEM, content: classifyPrompt(text, trackers), schema: classifySchema(ids), maxTokens: 200 }, key, fetchImpl)
  return (r.ok && classificationFromAI(r.value, ids)) || fallback()
}
```

- Modelo `HAIKU_VOICE_MODEL` (`claude-haiku-5-5`), `thinking` desactivado y timeout `HAIKU_TIMEOUT_MS` (8 s), todo heredado de `postHaiku`. La clave nunca va a la consola ni a los errores (`postHaiku` ya lo garantiza).
- El comentario de `classify.ts:11` pasa a decir: «classify() es el respaldo de classifyAI() (haiku.ts) y el oráculo del selfcheck».
- `ponytail:` en `classifyAI`: «una llamada sin reintentos ni caché; si falla, la heurística sin avisar del error. Mostrar `aiError` si se echa de menos».

## 8. UI

### 8.1 Editor de rutinas (`GymRoutines.tsx`, paleta HERO, clases de `gymStyle.ts`)

- En cada fila de la lista: «Cargar», **«Editar»** (`aria-label="Editar rutina {nombre}"`) y «Borrar», en ese orden. Hay un solo editor abierto a la vez (`editingId`). Si la rutina desaparece (borrada en otra pestaña), el editor se cierra solo, porque se busca por id.
- El editor se abre en línea, dentro del `<li>` de esa rutina, con un borrador local `{ name, items }` copiado de la rutina:
  - `<h3 tabIndex={-1}>` «Editar rutina» recibe el foco al abrir (`setTimeout(…, 0)`, como `loadRoutine`).
  - Campo de texto con la etiqueta **«Renombrar rutina»** (`maxLength={40}`). No puede llamarse «Nombre de la rutina», porque ese texto lo usan los tests del formulario de guardar.
  - `<ol>` de ejercicios. Cada `<li>` lleva el nombre (`exerciseName`; si no está en `active`, se añade « (no disponible)» en `text-hero-muted`) y una fila de controles con `flex-wrap`, todos `min-h-11 min-w-11`:
    - `−` con `aria-label="Menos series de {nombre}"`, desactivado en 1.
    - El texto `{n} series` (o `1 serie`), `tabular-nums`.
    - `+` con `aria-label="Más series de {nombre}"`, desactivado en 10.
    - Subir (`ArrowUp`, `aria-label="Subir {nombre}"`), desactivado en el primero.
    - Bajar (`ArrowDown`, `aria-label="Bajar {nombre}"`), desactivado en el último.
    - «Quitar» con `aria-label="Quitar {nombre}"`, desactivado si queda uno.
  - Error en `<p id="gym-routine-edit-err">` con `CircleAlert`, enlazado con `aria-describedby` al campo de nombre. Textos según el problema:
    - `name`: «El nombre debe tener entre 2 y 40 caracteres.»
    - `dup`: «Ya tienes una rutina con ese nombre.»
    - `empty`: «Deja al menos un ejercicio; si no, borra la rutina.»
    - `items`: «Revisa los ejercicios: de 1 a 10 series cada uno.»
  - Botones «Guardar cambios» (`primary`) y «Cancelar» (`secondary`), en `grid grid-cols-2 gap-3`.
- **Guardar:** `next = { id, name: trackerName(name), items }`. Si `checkRoutine(next, routines)` da un problema, se muestra el error y no se cierra. Si no: `onSaveRoutine(next)`, se cierra el editor, `onStatus('Rutina {nombre} actualizada.')` y el foco va al `<h2>` «Rutinas». **Cancelar** cierra sin guardar y lleva el foco al mismo `<h2>`.
- Si la rutina editada está cargada, el panel «Rutina: X» se actualiza solo, porque deriva por id.
- `GymRoutines` es presentacional. Props: `routines`, `log`, `day`, `routineDay`, `exercises` (los propios, para `exerciseName`), `active`, `onSaveRoutine`, `onDeleteRoutine`, `onLoad(r)` y `onStatus(text)`. El estado de los formularios de guardar y editar vive dentro de `GymRoutines`. `loadedId`, `loadedRef` y el `role="status"` se quedan en `GymView`.

### 8.2 Partición de `GymView` (T2)

Es un refactor puro. Mismo orden de tarjetas, mismos textos, ids (`gym-records`, `gym-progress`, `gym-volume`, `gym-routines`, `gym-routine-err`, `gym-routine-help`), `aria-label` y foco (`routinesRef` pasa a `GymRoutines`). `GymStats` recibe `log`, `exercises`, `sel`, `name`, `kind`, `unit` y `today`, y hace sus propios `useMemo`. No se modifica ningún test en T2.

### 8.3 Aviso al reponer

- `TrackerCard` recibe la prop opcional `note?: string`. Si llega, pinta `<p aria-hidden className={`text-xs leading-5 ${c.muted}`}>{note}</p>` justo debajo de la fila −/cantidad/+ (dentro del bloque `relative`). Lleva `aria-hidden` porque lo anuncia el `role="status"` global.
- `MissionsView` recibe la prop `kept: { trackerId: string; key: string } | null` y la pasa así: `note={kept?.trackerId === s.tracker.id ? KEPT_TEXT : undefined}`. En `App`: `<MissionsView … kept={kept} />`.
- Desde Inicio («Hoy») solo llega el `liveText`; no hay tarjeta Gym visible.

### 8.4 Aviso de privacidad en «Escribir a mano» (`UnknownView`, paleta neutra `app-*`)

- Props nuevas:

  ```ts
  onClassify: (text: string, trackers: Tracker[], useAi: boolean) => Promise<Classification>
  ai: { notice: boolean; onAck: () => void } // notice = hay clave válida y foodAck.manual === undefined
  ```

- `analyze()`: si `ai.notice` es true y no se ha decidido en esta visita, `setAsk(true)` y no analiza. Si no, `onClassify(text, active, true)`.
- Panel en línea (no modal), en lugar del botón «Analizar con IA» mientras `ask`:
  - `<section aria-labelledby="ai-privacy">`, `rounded-lg border border-app-border p-3`.
  - `<h2 id="ai-privacy" tabIndex={-1}>`, con foco al aparecer, y el texto «Antes de analizar con IA».
  - Cuerpo `text-sm text-app-muted`: «Con tu clave de Anthropic, lo que escribes aquí y los nombres de tus misiones se envían a Anthropic (Claude Haiku) para proponer la rama y el tipo. No se envía nada más. Si eliges «Sin IA», se analiza en este dispositivo.»
  - Botones: «Entendido» (`NEUTRAL`), que hace `ai.onAck()` y después `run(true)`; y «Sin IA» (`SECONDARY`), que hace `run(false)` sin guardar nada.
- El estado de carga no cambia: «Analizando…», `aria-busy` y `readOnly`. Tampoco cambian el texto del botón «Analizar con IA», la propuesta, la confirmación de rama/tipo/unidad/XP ni el resto de pasos.
- En `App`:
  - `ackFood` acepta `'off' | 'label' | 'manual'`.
  - `onClassify={(text, list, useAi) => classifyAI(text, list, useAi ? loadAiKey() : null, navigator.onLine !== false)}`.
  - `ai={{ notice: aiKey.hint !== null && foodAck.manual === undefined, onAck: () => ackFood('manual') }}`.

## 9. Backlog (un commit por tarea; cada una deja `build`, `lint` y `test` en verde)

**T1 — `checkRoutine` + GY24**
- Archivos: `core/gym.ts`, `core/selfcheck.ts`.
- Implementar §7.1 y el assert GY24 (§11).
- Criterio de aceptación: `[selfcheck] done` sin fallos, GY1-GY23 intactos y nada en la UI todavía.

**T2 — Partir `GymView` sin cambiar comportamiento**
- Depende de: —.
- Archivos: `gymStyle.ts`, `GymStats.tsx`, `GymRoutines.tsx` (todavía sin editor) y `GymView.tsx`.
- Implementar §8.2.
- Criterio de aceptación: `GymView.tsx` por debajo de 260 líneas, `npm test` y `e2e` sin tocar ningún test, y el diff de textos y roles vacío. Para comprobarlo, buscar con grep los textos de las tarjetas antes y después.

**T3 — Editor de rutinas**
- Depende de: T1 y T2.
- Archivos: `GymRoutines.tsx`, `App.tsx` (upsert, §7.2), `App.test.tsx` y `a11y.test.tsx`.
- Implementar §8.1.
- Criterio de aceptación: tests de UI que guardan una rutina de 2 ejercicios y luego, con el editor:
  - renombran, suben el segundo, ponen +1 serie, guardan, y `life-rpg-gym-v1` conserva el mismo `id` con el orden y las series nuevas;
  - un nombre duplicado con otra tilde o en mayúsculas muestra «Ya tienes una rutina con ese nombre.» y no guarda;
  - «Quitar» está desactivado con un solo ejercicio;
  - «Cancelar» no cambia nada;
  - axe sin violaciones con el editor abierto.

**T4 — Aviso al reponer la sesión**
- Depende de: —.
- Archivos: `App.tsx`, `liveText.ts`, `MissionsView.tsx`, `TrackerCard.tsx`, `App.test.tsx`.
- Implementar §7.3 y §8.3.
- Criterio de aceptación: test que registra una serie hoy, va a Misiones HERO y pulsa «Restar 1 sesión a Gym» (verificar el `aria-label` real). Debe ver `KEPT_TEXT` en la tarjeta y en el `role="status"`, y el total del día de Gym sigue en 1. Sin series, el «−» no muestra el aviso. Si A1 se rechaza, la tarea no incluye `TrackerCard`/`MissionsView`.

**T5 — `classifyAI` en `haiku.ts` y fuera el proxy**
- Depende de: —.
- Archivos: `core/classify.ts`, `core/haiku.ts`, `core/selfcheck.ts`, `core/haiku.test.ts`, `UnknownView.tsx` (prop `onClassify`, de momento sin `ai`), `App.tsx` y `vite.config.ts`.
- Implementar §7.4.
- En esta tarea `App` pasa `onClassify={(text, list) => classifyAI(text, list, null, false)}`: solo heurística. Así ningún texto sale del dispositivo sin aviso, aunque esta tarea se despliegue sola.
- En `vite.config.ts`: quitar `key`, `proxy`, `server: { proxy }` y `__AI_PROXY__` del `define`, y conservar `loadEnv` (`BASE_PATH`, `SW_KILL`).
- Criterio de aceptación: `grep -r "__AI_PROXY__\|api/claude" app/src app/vite.config.ts` vacío; AI1 y AI2 en verde; casos de `haiku.test.ts` (§11).

**T6 — Haiku con la clave y aviso de privacidad**
- Depende de: T5.
- Archivos: `core/storage.ts` (`manual`), `core/storage.test.ts`, `UnknownView.tsx`, `App.tsx`, `App.test.tsx` y `a11y.test.tsx`.
- Implementar §8.4.
- Criterio de aceptación:
  - con clave y sin aceptar el aviso, sale el panel; «Entendido» guarda `manual` y llama a `fetch` (global simulado) una vez, contra `api.anthropic.com`, y se ve «La IA propone: …» con la rama de la respuesta;
  - con el aviso ya aceptado, no sale el panel;
  - «Sin IA» no llama a `fetch` y no guarda `manual`;
  - sin clave, no sale el panel y no hay `fetch`;
  - `fetch` que rechaza da la propuesta heurística;
  - una copia exportada no contiene `manual`;
  - axe sin violaciones con el panel abierto.

**T7 — Documentación**
- Depende de: T1-T6.
- Archivos y cambios:
  - **`CLAUDE.md`:** reescribir el punto de `classify.ts` («`classify()` es la heurística determinista por palabras clave que comprueba el selfcheck; `findSimilar`/`matchTracker`/`exactTracker`; `classificationFromAI` valida la respuesta de Haiku») y añadir en el de `voice.ts`/`haiku.ts` que `classifyAI` («Escribir a mano») usa `postHaiku` con la clave del usuario y el aviso `manual` de `life-rpg-food-privacy-v1`, que sin clave, sin conexión o ante un fallo se usa `classify()`, y que no hay proxy de dev. En `gym.ts`, añadir `checkRoutine` (GY24) y la edición de rutinas. En `storage.ts`, `FoodPrivacy` pasa a ser `{ off?, label?, manual? }`. Eliminar toda mención a `/api/claude`, `__AI_PROXY__` y `ANTHROPIC_API_KEY`.
  - **`AGENTS.md`:** frase equivalente sobre `classifyAI` y `checkRoutine`, sincronizada a mano.
  - **`docs/ESTADO-ACTUAL.md`:**
    - Fila Gym: quitar «ni edición de rutinas», «no avisa» y «ronda las 380 líneas».
    - Fila IA: un único camino con la clave del usuario; se elimina la frase «unificar `classifyAI` … es otro encargo».
    - §2 y §5: recoger la eliminación del proxy, si se mencionan.
  - **`docs/DEPLOY.md`:**
    - Líneas 9-10: la IA solo funciona con la clave que cada usuario pega en Ajustes; no hay variable de entorno.
    - Línea 56: «"Escribir a mano" sin clave responde al instante con la heurística y no hay peticiones a `api.anthropic.com` en Network».
  - **`app/README.md`** (línea 12): la IA se configura en Ajustes con la clave del usuario.
  - La decisión vigente «IA: solo heurística en producción» de `docs/cycles/STATE.md` la actualiza el orquestador o el `cycle-analyst`, no esta tarea.
- Criterio de aceptación: `grep -rn "classifyAI\|__AI_PROXY__\|api/claude\|ANTHROPIC_API_KEY" CLAUDE.md AGENTS.md docs app/README.md` solo devuelve frases nuevas y coherentes.

## 10. Riesgos

| Riesgo | Prevención | Recorte |
|---|---|---|
| T2 rompe tests por un texto, un id o el foco movidos. | Mover el JSX tal cual y no cambiar ningún test en T2. | Extraer solo `GymRoutines` (sin `GymStats`). |
| Etiquetas duplicadas entre el formulario de guardar y el editor. | La etiqueta del editor es «Renombrar rutina» y los `aria-label` incluyen el nombre de la rutina. | — |
| Controles del editor apretados a 320 px. | `flex-wrap` y el nombre en su propia línea. | Quitar los iconos y dejar el texto «Subir»/«Bajar». |
| Se envía texto a Anthropic sin aviso. | T5 deja solo la heurística. La clave solo se pasa en T6, y solo tras «Entendido». | — |
| Tests que hoy guardan una clave y pasan por «Escribir a mano». | Revisarlos en T6 (ahora sale el panel). Usar el mock global de `fetch` como en los tests de voz; la API real nunca se llama. | — |
| Haiku clasifica peor que la heurística en algún caso. | El usuario siempre confirma rama, tipo, unidad y XP (no cambia). | — |

## 11. Verificación

**Asserts nuevos (`selfcheck.ts`). No cambia ningún assert existente.**
- **GY24 `checkRoutine`**, con `a = { id: 'routine-a', name: 'Push', items: [bench-press:3, squat:2] }` y `b = { id: 'routine-b', name: 'Pierna', items: [squat:4] }`:
  - `checkRoutine(a, [a, b]) === null` (ignora su propio id);
  - `{…a, name: 'piérna'}` → `'dup'`;
  - `{…a, name: 'P'}` → `'name'`;
  - `{…a, items: []}` → `'empty'`;
  - `exerciseId` repetido → `'items'`;
  - `sets` 0, 11 o 2.5 → `'items'`;
  - 21 ítems distintos → `'items'`;
  - `checkRoutine(a, [])` no muta `a` (comprobar con `JSON.stringify` antes y después).
- **AI1 `classificationFromAI`:**
  - la respuesta válida `{ branch:'villain', confidence:'alta', type:'count', reason:' Comida basura ', matchId:'burgers' }` con `ids = ['burgers']` da `reason === 'Comida basura'`, `xpPerUnit === TYPE_DEFAULTS.count.xpPerUnit`, `matchId === 'burgers'` y `reasons.length === 0`;
  - con `matchId: 'none'` da `matchId === undefined`;
  - da `null` con: `branch` desconocido, `matchId` que no está en `ids`, `reason` en blanco, `type: 'custom'`, `null` y `'texto'`.
- **AI2 `classifyPrompt` y `classifySchema`:**
  - `classifyPrompt('<b>pizza</b>', [{ …tracker, id: 'beer', name: 'Be<e>r' }])` no contiene `<b>` ni `<e>`, contiene `<actividad>` y `beer:`;
  - `classifySchema(['beer']).properties.matchId.enum` es igual a `['beer', 'none']`.

**Tests**
- **`haiku.test.ts` (`classifyAI`):**
  - con `fetch` simulado que responde bien: URL `https://api.anthropic.com/v1/messages`, `model === HAIKU_VOICE_MODEL`, cabecera `x-api-key` y resultado de la IA;
  - `key = null` o `online = false`: `fetch` no se llama y el resultado es igual a `{ ...classify(text), matchId: findSimilar(...)?.id }`;
  - con 401, 429, red caída, timeout (`AbortError`), JSON inválido o `stop_reason: 'refusal'`: la heurística, sin lanzar y sin la clave en ningún `console.*` (espiar con `vi.spyOn`).
- **`storage.test.ts`:** `loadFoodPrivacy` conserva `manual` si es string y lo descarta si es de otro tipo.
- **UI y a11y:** los de T3, T4 y T6.

**Comandos (desde `app/`):** `npm run build`, `npm run lint` y `npm test` en verde en cada tarea. `npm run e2e` en T2 y al final. En dev, `[selfcheck] done` sin fallos.

**Checklist manual**
- [ ] Gym: editar una rutina (renombrar, subir/bajar, ±series, quitar) y recargar: persiste, y el panel «Rutina: X» cargado refleja los cambios.
- [ ] Gym a 320 px: los controles del editor no se cortan y se pueden tocar.
- [ ] Misiones HERO: con series hoy, «−» en Gym muestra «Hay series ese día: la sesión se mantiene.» y el total sigue en 1.
- [ ] «Escribir a mano» con clave: el aviso sale una vez; «Entendido» → en Network hay una única petición a `api.anthropic.com`; después ya no sale. «Sin IA» → ninguna petición.
- [ ] Sin clave o en modo avión: la propuesta heurística sale al instante, sin peticiones.
- [ ] `npm run dev` sin `.env.local`: arranca sin avisos y no hay ningún `/api/claude` en Network.

## 12. Handoff para Claude Code

- Rama `cycle-41`. Ejecutar las tareas en orden T1 → T7, con un commit por tarea («ciclo 41 T<n>: …»). T4 y T5 no dependen de T1-T3, pero se mantiene el orden.
- Antes de T2, anotar las líneas de `GymView.tsx` y hacer grep de los textos de las tarjetas, para comprobar después que no ha cambiado ninguno.
- `selfcheck.ts` es el oráculo: si GY1-GY23, CV o FI fallan, se arregla el código, nunca los asserts.
- No añadir dependencias. Componentes presentacionales con callbacks. Solo tokens `hero-*`/`app-*`: sin hex ni `slate-*`.
- En T6, la clave se lee con `loadAiKey()` dentro del callback de `App`. `UnknownView` nunca accede a `storage`.
- Cerrar con `npm run build && npm run lint && npm test` desde `app/` y `npm run e2e` al final. Push a `main` solo cuando lo pida el usuario.
