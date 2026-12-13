# TECH SPEC — Ciclo 42: proteger el almacenamiento y aviso de Dieta

Fuentes: `docs/cycles/cycle-42/proposals.md`, `evaluation.md` (P42.1 y P42.3 con sus cambios), `cycle-41/analysis.md`, `STATE.md` (D1). Rama `cycle-42`. Las líneas citadas están comprobadas en el código de `cycle-42` (= `main` tras el ciclo 41).

## 1. Resumen

- **P42.1:** `persist()` se pide en el primer guardado de la sesión hecho por el usuario (D1), no solo al exportar. «Tus datos» muestra si el navegador ha aceptado proteger los datos (`navigator.storage.persisted()`). En Safari de iOS sin instalar, además, una línea que recomienda instalar la app. El espacio usado se mide al entrar en Inicio y después de importar, fusionar, recuperar o «Borrar todo». Ya no se mide con cada cambio de datos.
- **P42.3:** el «−» o el «Deshacer» de la tarjeta Dieta que repone `dieta-auto-<día>` muestra el mismo aviso que T4 de Gym, con texto propio: «Las kcal de ese día están en rango: Dieta se mantiene.»
- **Fuera del alcance:** copias automáticas, purgar `.backup.<stamp>` (D3), cambiar el recordatorio de 14 días, cambiar `dietSync` o FD7, y retirar el automático a mano. No hay dependencias nuevas, ni cambios de formato persistido, ni asserts de selfcheck nuevos.

## 2. Decisiones técnicas

| Tema | Decisión |
|---|---|
| Dónde se detecta el «primer guardado» | Hay un único efecto en `App.tsx` con dependencias `[events, custom, gym, food]`. Se salta mientras los cuatro sigan siendo idénticos (`===`) a `loaded.*`, es decir, al arrancar, también en el doble montaje de StrictMode. Lo controla un `useRef` que vale una vez por sesión. Así se cubren todos los caminos de guardado sin tocar cada handler. |
| Gesto | El efecto se ejecuta en el commit que sigue al clic, dentro de la activación transitoria. Un evento `storage` de otra pestaña también puede dispararlo sin gesto. Se acepta: `requestPersist` mira `persisted()` antes de pedir y solo ocurre una vez por sesión. |
| Estado `persisted` | `useState<boolean \| null>(null)` en App. No se guarda. Al montar se lee `persistState()`, que no abre diálogos. Se actualiza con el resultado de `requestPersist()`. `null` (sin API o con error) oculta la línea. |
| API en `storage.ts` | `requestPersist()` pasa a devolver `Promise<boolean \| null>` y se añade `persistState()`. Siguen en la única capa de persistencia. |
| iOS sin instalar | `navigator.standalone === false`: solo existe en Safari de iOS e iPadOS. No se mira el UA. Helper `isIosBrowser` en `src/speech.ts`, junto a `isIosStandalone`. |
| Medir el espacio sin duplicar | No se llama a `setUsage(storageUsage())` dentro de los handlers, porque mediría **antes** de guardar: los `save*` van en efectos. Se usa un contador `usageTick` (`useReducer`) que los cuatro handlers incrementan. El efecto de medida pasa a depender de `[screen, usageTick]`. Sigue declarado **después** de los efectos de guardado y de `useFood`, así que mide lo ya escrito en el mismo commit. Así hay una sola llamada por cambio. |
| Texto «kept» por tracker | `keptText(trackerId)` en `components/liveText.ts` sustituye a la constante `KEPT_TEXT`. Se mantienen el estado `kept`, su temporizador de 3,2 s y los `setKept(null)` de reset, importar, fusionar y recuperar. |
| Condición de Dieta | `extra.some(e => e.amount > 0)`: avisa solo si `dietSync` **repone** el automático, nunca si lo retira. |

## 3. Decisiones que requieren aprobación

Ninguna. D1 ya está aprobada: el diálogo de Firefox sale en el primer guardado.

## 4. Impacto en el código

| Archivo | Cambio |
|---|---|
| `app/src/core/storage.ts` | `requestPersist()` devuelve `Promise<boolean \| null>`. Nuevo `persistState()`. |
| `app/src/core/storage.test.ts` | Tests de `requestPersist`/`persistState` con `navigator.storage` simulado. |
| `app/src/speech.ts` | Añade `isIosBrowser()`. |
| `app/src/App.tsx` | `usageTick`, cambio del efecto de medida, `remeasure()` en los 4 handlers, estado `persisted`, efecto del primer guardado, `export` actualiza `persisted`, prop `persisted` a `HomeView`, `setKept` también para Dieta y `keptText` en el `role="status"`. |
| `app/src/components/HomeView.tsx` | Prop `persisted` y dos líneas nuevas en «Tus datos». |
| `app/src/components/liveText.ts` | `KEPT_TEXT` → `keptText(trackerId)`. |
| `app/src/components/MissionsView.tsx` | Usa `keptText(s.tracker.id)` (línea 75). |
| `app/src/App.test.tsx` | U42 pasa a usar `keptText('gym')`. Tests nuevos: U-S3, U-P1 a U-P4 y U44. |
| `CLAUDE.md`, `AGENTS.md` (si lleva la misma frase), `docs/ESTADO-ACTUAL.md` | Documentación (T4). |

## 5. Modelos de datos

No cambian los tipos persistidos. Solo cambian firmas:

```ts
// storage.ts
export function persistState(): Promise<boolean | null>   // null = sin API o error
export function requestPersist(): Promise<boolean | null> // true/false = respuesta del navegador
// liveText.ts
export function keptText(trackerId: string): string        // '' si el tracker no tiene aviso
// HomeView Props
persisted: boolean | null
```

## 6. Persistencia y migración

No hay claves nuevas ni cambios de formato, así que no hace falta migración. `persisted` y `usageTick` son estado de sesión. `navigator.storage.persist()` no escribe nada en localStorage.

## 7. Lógica de dominio

### 7.1 `storage.ts` (sustituye a las líneas 522-525 y conserva el `ponytail:`)

```ts
// ponytail: persist() es una petición; el navegador puede ignorarla (Safari borra tras 7 días sin uso). La garantía real es exportar.
export function persistState(): Promise<boolean | null> {
  const s = navigator.storage
  return s?.persisted ? s.persisted().catch(() => null) : Promise.resolve(null)
}
export function requestPersist(): Promise<boolean | null> {
  const s = navigator.storage
  if (!s?.persisted || !s.persist) return Promise.resolve(null)
  return s.persisted().then(p => p || s.persist()).catch(() => null)
}
```

### 7.2 Medir el espacio (`App.tsx:129-132`)

```ts
const [usage, setUsage] = useState(() => storageUsage())
const [usageTick, remeasure] = useReducer((n: number) => n + 1, 0)
// ponytail: se mide al entrar en Inicio y tras importar/fusionar/recuperar/borrar; lo que se apunta estando en Inicio no se vuelve a medir hasta volver a entrar.
// Debe ir DESPUÉS de los efectos de guardado (y de useFood): mide lo ya escrito en el mismo commit.
// oxlint-disable-next-line react/set-state-in-effect -- medir tras guardar (mismo patrón que los efectos de guardado)
useEffect(() => { if (screen === 'home') setUsage(storageUsage()) }, [screen, usageTick])
```

Se llama a `remeasure()` solo en el camino de éxito, junto a la línea `setEvents(...)` de `reset` (393), `importData` (433), `mergeData` (456) y `restore` (476). En los retornos tempranos (cancelar o fallo de `backupCurrent`) no se toca nada que haya que medir.

### 7.3 Primer guardado (D1), en `App.tsx`, después de `useFood`

```ts
const [persisted, setPersisted] = useState<boolean | null>(null)
useEffect(() => { void persistState().then(setPersisted) }, [])
const persistAsked = useRef(false)
// D1: persist() en el primer guardado de la sesión hecho por el usuario; nunca al arrancar (Firefox muestra un diálogo)
useEffect(() => {
  if (persistAsked.current) return
  if (events === loaded.events && custom === loaded.custom && gym === loaded.gym && food === loaded.food) return // arranque, también en el doble montaje de StrictMode
  persistAsked.current = true
  void requestPersist().then(setPersisted)
}, [events, custom, gym, food, loaded])
```

- En `exportData` (`App.tsx:399`): `done` llama a `void requestPersist().then(setPersisted)`. Hay que actualizar el comentario de la línea para que diga «también al exportar».
- Si oxlint marca alguna de las dos líneas como `set-state-in-effect`, se añade el `oxlint-disable-next-line` con su motivo, como en las líneas 123-131. No se cambia la estructura.
- Antes de cerrar T2 hay que comprobar que ningún efecto de montaje cambia `events`, `custom`, `gym` o `food`. Hoy no lo hace ninguno: `useFood` solo guarda y el efecto `storage` solo reacciona a otra pestaña. Si alguno lo hiciera, `persist()` saltaría al arrancar. El test U-P1 lo detecta.

### 7.4 Aviso al reponer Dieta (`App.tsx:246-248`)

```ts
if (amount < 0 && extra.some(e => e.amount > 0) && (t.id === GYM_TRACKER || t.id === DIET_TRACKER)) setKept({ trackerId: t.id, key: ev.id })
```

Para Gym esto equivale a lo de antes, porque `ensureAuto` solo añade eventos positivos. `dietSync` no se toca y FD7 sigue igual.

`liveText.ts`:

```ts
const KEPT: Record<string, string> = {
  [GYM_TRACKER]: 'Hay series ese día: la sesión se mantiene.',
  [DIET_TRACKER]: 'Las kcal de ese día están en rango: Dieta se mantiene.',
}
export const keptText = (trackerId: string) => KEPT[trackerId] ?? ''
```

Línea 511 de `App.tsx`: `… || (kept ? keptText(kept.trackerId) : '')`. Línea 75 de `MissionsView.tsx`: `note={kept?.trackerId === s.tracker.id ? keptText(s.tracker.id) : undefined}`.

## 8. UI

«Tus datos» (`HomeView.tsx`) añade, justo después de la línea «Espacio usado» (294-298), dos líneas con el mismo estilo `text-xs leading-5 text-app-muted`, sin icono y sin colores nuevos:

| Condición | Texto |
|---|---|
| `persisted === true` | «El navegador ha aceptado protegerlos de su limpieza automática; la copia exportada sigue siendo la garantía.» |
| `persisted === false` | «El navegador puede borrarlos si necesita espacio: exporta una copia.» |
| `persisted === null` | (nada) |
| `isIosBrowser()` | «Safari puede borrar los datos de esta web si no la abres en 7 días. Instálala en la pantalla de inicio para evitarlo.» |

- La línea de iOS es independiente de `persisted`. Va antes de la línea fija de la 308 («En iPhone y iPad, la app añadida…»), que explica cómo pasar los datos, y la 308 no se toca.
- No hay estado de carga: mientras se resuelve `persisted()`, el valor es `null` y no se muestra nada.
- P42.3: la nota visible de la tarjeta Dieta y el `role="status"` funcionan como en T4 (3,2 s). No hay toast ni estilos nuevos.

## 9. Backlog (un commit por tarea; cada tarea pasa `npm run build`, `npm run lint` y `npm test` desde `app/`)

**T1 — Medir el espacio al entrar en Inicio y tras las operaciones de copia**
- Archivos: `App.tsx` y `App.test.tsx`.
- Qué: §7.2.
- Test U-S3. Parte de `localStorage` con `life-rpg-food-v1.backup.20261008T123456` de 3.400.000 caracteres (68 %, sin aviso). Al importar una copia válida con unos 2.000 eventos (más de 150.000 caracteres; `window.confirm` simulado a `true`, mismo patrón que los tests de importar existentes), aparece «está casi lleno» sin salir de Inicio. Sin `remeasure` el test debe fallar.
- Aceptación: U-S1, U-S2 y U-S3 en verde, y ninguna llamada a `setUsage` fuera del efecto.

**T2 — `persist()` en el primer guardado y estado en «Tus datos»**
- Depende de: T1 (mismo archivo; solo por orden).
- Archivos: `storage.ts`, `storage.test.ts`, `speech.ts`, `App.tsx`, `HomeView.tsx` y `App.test.tsx`.
- Qué: §7.1, §7.3 y §8.
- Tests en `storage.test.ts` (ST-P1), con `navigator.storage` simulado vía `Object.defineProperty(navigator, 'storage', { value, configurable: true })` y restaurado en `afterEach`:
  - `persisted` → `true`: no llama a `persist` y resuelve `true`;
  - `persisted` → `false`: llama a `persist` y resuelve su valor;
  - sin API: resuelve `null`;
  - `persisted` rechaza: resuelve `null`;
  - `persistState`: devuelve `true`, `false` o `null`.
- Tests UI con el mismo simulado:
  - **U-P1:** con `persisted` → `false` y `persist` → `true`, tras el render (y `await` de microtareas) sale «puede borrarlos» y `persist` no se ha llamado. Al pulsar «Cargar ejemplo», `persist` se llama una vez y la línea pasa a «ha aceptado protegerlos». Tras otro `+1` en HERO y volver a Inicio, `persist` sigue en una llamada.
  - **U-P2:** con `persisted` → `true` sale «ha aceptado protegerlos» y, tras un guardado, `persist` no se llama.
  - **U-P3:** sin API (`value: undefined`) no aparece ninguna de las dos líneas y guardar no lanza.
  - **U-P4:** con `navigator.standalone = false` sale la línea de Safari; sin la propiedad, no sale (mismo patrón que `speech.test.ts:95-97`).
- Aceptación: tests en verde y `a11y.test.tsx` sin violaciones.

**T3 — Aviso al reponer Dieta**
- Archivos: `liveText.ts`, `App.tsx`, `MissionsView.tsx` y `App.test.tsx`.
- Qué: §7.4.
- U42 cambia `KEPT_TEXT` por `keptText('gym')`; el resto de U42 se queda igual.
- Test U44, hermano de U42: `openFood(); setGoal(); quick('1900'); go('HERO')`, clic en `/^Restar 1 .* a Dieta$/`.
  - `getAllByText(keptText('dieta'))` tiene longitud 2 (tarjeta y `role="status"`).
  - `statusText()` contiene ese texto.
  - Con `vi.waitFor`, la suma de `amount` de `dieta` en `stored()` es 1.
- Aceptación: U42, U44 y U-FD4 en verde, y `selfcheck` (FD7) sin cambios.

**T4 — Documentación**
- `CLAUDE.md`, en la descripción de `storage.ts`: cambiar «`requestPersist()` se pide al exportar» por «`requestPersist()` se pide en el primer guardado de la sesión hecho por el usuario y al exportar; `persistState()` alimenta la línea de estado de "Tus datos"». Lo mismo en `AGENTS.md` si contiene la frase.
- `docs/ESTADO-ACTUAL.md`:
  - fila «Persistencia» de §4: `persist` se pide en el primer guardado y «Tus datos» muestra el estado y el aviso de Safari sin instalar;
  - el texto de «Tus datos»: medida al entrar en Inicio y tras las operaciones de copia;
  - el aviso al reponer Dieta junto al de Gym;
  - revisar §3 y §5 según el análisis del 41 (P42.2 sigue pendiente).
- No se toca `STATE.md`, que es cosa del orquestador.

## 10. Riesgos

| Riesgo | Prevención / recorte |
|---|---|
| Un efecto de montaje cambia los datos y `persist()` salta al arrancar (diálogo de Firefox sin gesto) | Comparación por identidad con `loaded.*` y U-P1, que comprueba «no se llama tras el render». |
| Firefox vuelve a preguntar en cada sesión si el usuario cierra el diálogo sin decidir | Se acepta (D1). Como mucho una vez por sesión. |
| Medida desfasada tras apuntar mucho en Inicio o tras «Cargar ejemplo» | Es el comportamiento aceptado por el evaluador (`ponytail:`). El fallo real de guardado ya lo avisa `SaveFailBanner`. |
| El efecto de medida se reordena por encima de los de guardado y mide antes de escribir | Comentario en el código y U-S3. |
| Texto `persisted === true` leído como una garantía | Texto prudente que remite a la copia exportada. |
| Recorte | Si T2 se complica, sale T1 + T3, y T2 se queda solo con la línea de estado, con `persist()` solo al exportar. |

## 11. Verificación

- `selfcheck.ts`: sin asserts nuevos ni cambiados. No hay lógica de dominio nueva en `core/`: `requestPersist`/`persistState` dependen de `navigator` y se prueban en `storage.test.ts`. Debe seguir terminando con `[selfcheck] done`.
- Tests: ST-P1, U-S3, U-P1 a U-P4 y U44 nuevos; U42 ajustado.
- Cierre: `npm run build`, `npm run lint` y `npm test` en verde desde `app/`. `npm run e2e` lo pasa la CI.
- Checklist manual:
  1. Chrome: usuario nuevo, Inicio sin línea de `persist()` o con «puede borrarlos»; tras el primer `+1`, `navigator.storage.persisted()` en la consola y la línea coinciden.
  2. Firefox: el diálogo sale al primer `+1`, no al cargar la página.
  3. Safari de iPhone sin instalar: sale la línea de Safari. En la PWA instalada no sale.
  4. Importar una copia: «Espacio usado» cambia sin salir de Inicio.
  5. Dieta en rango, «−» en la tarjeta: nota de unos 3 s y el total se queda en 1. Recargar: sigue en 1.
  6. Móvil a 320 px: las líneas nuevas de «Tus datos» no desbordan.

## 12. Handoff para Claude Code

Trabaja en la rama `cycle-42`, con T1 → T2 → T3 → T4 y un commit por tarea. Antes de T1, lee `App.tsx:120-180` y `:384-478`. El orden de los efectos es parte del diseño: el efecto de medida y el del primer guardado van **después** de los `save*` y de `useFood`. No llames a `storageUsage()` dentro de los handlers. No cambies `dietSync`, `ensureAuto`, el temporizador de `kept` ni los `setKept(null)` existentes. Sin dependencias nuevas. Si un test de `navigator.storage` se contamina entre casos, restaura la propiedad en `afterEach`. Al terminar, pasa `build`, `lint` y `test`, y comprueba `[selfcheck] done` en `npm run dev`.
