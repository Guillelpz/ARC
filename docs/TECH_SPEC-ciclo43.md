# TECH_SPEC — Ciclo 43: fechas por voz y olvidar la frase al deshacer (P42.2)

Fuente: `docs/cycles/cycle-42/proposals.md` (P42.2) con los cambios de `cycle-42/evaluation.md`, aprobados por el usuario (acepta que «N/M» y los meses sueltos se sigan guardando hoy). Rama `cycle-43`. Un commit por tarea.

## 1. Resumen

- **(a)** La captura por voz (y «Dictar» de Comida, que usa el mismo `isOtherDay`) trata como **otro día** las fechas con número y mes juntos: «el 3 de octubre», «3 octubre», «october 3», «on the 3rd of may», «may 3rd». Se aplica C6 tal cual: no guarda y muestra el aviso. Ocurre en el dispositivo, antes de Haiku: vale sin clave, con Haiku caído y con clave (no se llama).
- **(b)** Deshacer desde misiones o desde «Hoy» un registro de hábito que creó la captura olvida su frase en la memoria O1 (`forget`). Mapa id → frase en un `useRef` de App.
- **No entra:** «N/M» (choca con «1/2 manzana»), meses sueltos («may», «march»), ordinales y «uno» en palabra («el primero de mayo», «el uno de mayo», «the third of may»), cambios en `OTHER_DAY_WORDS`, parsear la fecha para usarla, guardar en otro día por voz, olvidar al deshacer series de Gym o entradas de Comida desde sus pantallas y las métricas de Haiku (P39.2).

## 2. Decisiones técnicas

| Tema | Decisión |
|---|---|
| Dónde detectar | Dos alternativas nuevas dentro de `OTHER_DAY_RE` (`capture.ts`). Así las cubren `routeCapture`, `localCapture` (otro día → `done`, sin Haiku), `localFood`, `interpretFood` y `memoKey` sin tocar a quien llama. |
| Meses | Solo nombres completos ES/EN (`septiembre` y `setiembre`). Sin abreviaturas («oct», «sept»): una abreviatura dictada es rara y «mar» choca con otras palabras. |
| Día | De 1 a 31, sin dígitos ni punto pegados («2026» y «3.5» no cuentan). Sufijo inglés opcional («3rd» llega como `3 rd` tras `captureNorm`). |
| «mes + número» | No cuenta si al número le sigue una unidad o una palabra de series («I march 3 km», «may 2 times»). Evita el falso positivo del verbo inglés con cantidad. «número + mes» no lleva esta guarda porque la unidad iría entre los dos. |
| `OTHER_DAY_WORDS` | Sin cambios (evaluación: quitaría «may»/«march» del nombre de un hábito nuevo). |
| Prompts | Añadir «el 3 de octubre» a los ejemplos de `otherDay` en `CAPTURE_SYSTEM` y `FOOD_SYSTEM`. Solo cubre lo que el regex no ve (p. ej. ordinales en palabra), porque una fecha detectada ya no llega a Haiku. |
| Texto del mapa (b) | `captureAdd` recibe la frase como tercer argumento (`onAdd(trackerId, amount, text)` en `CaptureView`). Se registran los tres sitios que llaman a `onAdd`: guardado directo, «Apuntar» y formulario de cantidad. `forget` de una frase que nunca se aprendió no hace nada, así que no hace falta distinguirlos. |
| Cuándo olvidar | En `undo` de App, siempre que el id del evento esté en el mapa; después se borra la entrada. No se condiciona al valor de `add`: con Gym, si se repone la sesión, devuelve `-1 + 1 = 0` aunque el deshacer sí se aplicó. Cubre misiones, «Hoy» y el «Deshacer»/«Editar» de la propia captura (allí el `onForget` posterior no hace nada). El «−» no es un deshacer y no olvida. |
| Persistencia del mapa | Ninguna: `useRef` de sesión. Tras recargar, deshacer no olvida (`ponytail:`). |

## 3. Decisiones que requieren aprobación

Ninguna. Todo cae dentro de lo aprobado (C6 sin cambios, M-B sin cambios, sin dependencias).

## 4. Impacto en el código

| Archivo | Cambio |
|---|---|
| `app/src/core/capture.ts` | `MONTHS`, `DATE_DAY` y `NOT_QTY`; dos alternativas nuevas en `OTHER_DAY_RE`. Se actualiza el `ponytail:` de `isOtherDay` (l. 61). |
| `app/src/core/haiku.ts` | Ejemplo «el 3 de octubre» en `CAPTURE_SYSTEM` (l. 137) y en `FOOD_SYSTEM` (l. 146). |
| `app/src/core/selfcheck.ts` | Asserts CV16 y CV17. |
| `app/src/App.tsx` | `capturedRef` (Map id → frase), `captureAdd(trackerId, amount, text)` y `undo` que olvida. |
| `app/src/components/CaptureView.tsx` | Tipo de `onAdd` con `text`; las tres llamadas pasan la frase; se quita el `ponytail:` de la l. 195. |
| `app/src/App.test.tsx` | U-C5b (fecha sin clave) y U-M4 (olvidar desde misiones). |
| `CLAUDE.md`, `AGENTS.md`, `docs/ESTADO-ACTUAL.md` | Documentación (T3). |

## 5. Modelos de datos

No hay tipos persistidos nuevos. Solo cambia una firma:

```ts
// CaptureView Props
onAdd: (trackerId: string, amount: number, text: string) => ActivityEvent | null
```

## 6. Persistencia y migración

Nada cambia en localStorage. La memoria `life-rpg-capture-memo-v1` sigue igual. Una entrada aprendida antes con una frase que ahora es «otro día» ya no se alcanza, porque `memoKey` devuelve `null` para esa frase. Queda en la LRU hasta que otras entradas la expulsen (tope 200). Es inocuo y no hace falta migrarla.

## 7. Lógica de dominio

### 7.1 `capture.ts` (a)

Va justo antes de `OTHER_DAY_RE`; `ALL_UNITS` ya está definido en la l. 40:

```ts
const MONTHS = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|' +
  'january|february|march|april|may|june|july|august|september|october|november|december)'
const DATE_DAY = '(?<![\\d.])(?:[1-9]|[12]\\d|3[01])(?![\\d.])(?: (?:st|nd|rd|th))?' // «3rd» llega como «3 rd» tras captureNorm
const NOT_QTY = `(?! (?:${[...ALL_UNITS, 'x', 'rep', 'reps', 'serie', 'series', 'set', 'sets'].join('|')})\\b)` // «I march 3 km» no es fecha
```

Se añaden al array de `OTHER_DAY_RE`:

```ts
`${DATE_DAY}(?: (?:de|of))? ${MONTHS}`,        // el 3 de octubre, 3 octubre, 3 rd of may
`${MONTHS} (?:the )?${DATE_DAY}${NOT_QTY}`,    // october 3, may 3 rd, may the 3 rd
```

El `ponytail:` de la l. 61 pasa a ser: `// ponytail: lista cerrada + fechas con número y mes juntos (nombres completos ES/EN). «N/M», meses sueltos y ordinales o «uno» en palabra («el primero/uno de mayo») no cuentan: se guardan hoy.` («uno» se pierde porque `captureNorm` lo quita antes de convertir números).

Comportamiento esperado, siempre con `captureNorm` delante, como hoy:

| `isOtherDay` true | `isOtherDay` false |
|---|---|
| el 3 de octubre corrí 5 km · el tres de octubre corrí 5 km · el 3 de octubre de 2026 · on October 3rd I ran 5 km · on the 3rd of may I read 10 pages · may 3rd I ran 5 km · 3 octubre leí 20 páginas | 3 de 5 · 3x5 press banca · 1/2 manzana · I may run 5 km · I march 3 km · corrí 5 km en octubre · 80kg bench press 5 reps |

### 7.2 App (b)

```ts
// ponytail: solo en memoria de sesión (tras recargar, deshacer no olvida) y solo hábitos; deshacer series de Gym o entradas de Comida desde sus pantallas no olvida la frase.
const capturedRef = useRef(new Map<string, string>()) // id del evento de la captura → frase dicha

const undo = (t: Tracker, e: ActivityEvent) => {
  const text = capturedRef.current.get(e.id)
  if (text !== undefined) { capturedRef.current.delete(e.id); forgetCapture(text) }
  return add(t, -e.amount, e.occurredAt.slice(0, 10), e)
}
```

- `captureAdd(trackerId, amount, text)`: después de `push([ev], t)`, `capturedRef.current.set(ev.id, text)`.
- `HomeView.onUndo` y `MissionsView.onUndo` ya reciben `undo` y no cambian. `onUndoEvent={(t, ev) => { undo(t, ev) }}` (l. 507) tampoco.
- `CaptureView`: l. 123 `r.onAdd(tr.id, cmd.amount, cmd.text)`, l. 202 `ref.current.onAdd(t.id, cmd.amount!, cmd.text)` y l. 214 `ref.current.onAdd(res.t.id, n, res.text)`.
- En la l. 195 se borra el comentario `ponytail:` y se conserva la llamada `onForget(res.text)`, que es idempotente y simétrica con Gym y Comida.

## 8. UI

No hay cambios visuales. Una fecha dictada muestra el aviso C6 que ya existe: «Por voz solo se apunta hoy. Para otro día, hazlo a mano.» en la captura y `FOOD_OTHER_DAY` en «Dictar comida». Deshacer desde misiones no muestra ningún aviso nuevo.

## 9. Backlog

### T1 — Fechas como otro día (`core/`)
- **Objetivo:** (a) completo.
- **Archivos:** `core/capture.ts`, `core/haiku.ts`, `core/selfcheck.ts` y `App.test.tsx`.
- **Funcionalidad:**
  - Lo descrito en §7.1.
  - Prompts: en `CAPTURE_SYSTEM`, «(ayer, mañana, el otro día, el lunes, el 3 de octubre, yesterday, last night…)»; en `FOOD_SYSTEM`, «(ayer, anoche, el lunes, el 3 de octubre, yesterday, last night…)».
  - Asserts CV16 y CV17 (§11) y test U-C5b.
- **Dependencias:** ninguna.
- **Aceptación:**
  - Siguen en verde, sin cambios: CV1-CV15, MC1-MC6, FVZ12 y FVZ17.
  - En verde: CV16, CV17 y U-C5b.
  - `build`, `lint` y `test` en verde.

### T2 — Olvidar la frase al deshacer desde misiones
- **Objetivo:** (b) completo.
- **Archivos:** `App.tsx`, `components/CaptureView.tsx` y `App.test.tsx`.
- **Funcionalidad:** lo descrito en §7.2 y el test U-M4.
- **Dependencias:** ninguna (es independiente de T1).
- **Aceptación:**
  - U-M1, U-M2 y U-M3 sin cambios.
  - U-M4 en verde.
  - `build`, `lint` y `test` en verde.

### T3 — Documentación
- **Archivos:** `CLAUDE.md` y `AGENTS.md` (sincronizados a mano) y `docs/ESTADO-ACTUAL.md`.
- **Funcionalidad:**
  - `CLAUDE.md`/`AGENTS.md`, viñeta de `capture.ts`:
    - «Otro día → no guarda» pasa a «Otro día (palabras como «ayer» o fecha con número y mes, `isOtherDay`) → no guarda».
    - En la frase de `memory.ts` («se borra al «Deshacer»/«Editar» de la captura»), añadir «y al deshacer el registro desde misiones o «Hoy» en la misma sesión (mapa id → frase en App)».
    - «CV1-CV15» pasa a «CV1-CV17».
  - `ESTADO-ACTUAL.md`:
    - §4, fila Voz: quitar «fechas («el 3 de octubre») no detectadas» y «deshacer desde la pantalla de misiones no olvida la frase aprendida (P42.2b)». Añadir «fechas solo con número y mes («N/M», meses sueltos y ordinales en palabra se guardan hoy); deshacer tras recargar o desde Gym/Comida no olvida la frase».
    - Actualizar la l. 40 si cita «CV1-CV15».
- **Aceptación:** buscar «CV1-CV15», «no detectadas» y «P42.2b» en esos tres archivos no da resultados.

## 10. Riesgos

| Riesgo | Prevención / recorte |
|---|---|
| Falso positivo de «número + mes» en inglés («2 may be enough»): no guarda y avisa | Aceptado en la evaluación, porque el fallo es seguro (C6). Si aparece en el uso real, quitar `may` y `march` de la alternativa «número + mes». |
| El regex rompe frases de gym o de comida con números | CV17 fija los casos («3 de 5», «3x5», «1/2 manzana», «I march 3 km»). El resto del selfcheck (CV/FVZ) cubre frases con números. |
| `[...ALL_UNITS]` contiene caracteres de regex | Hoy solo hay letras, comprobado en `UNIT_WORDS`, así que no hace falta escaparlas. Si un día entra una unidad con símbolo, usar `esc` (`voice.ts`). |
| Doble `forget` (App + `CaptureView`) | Es idempotente: `forget` devuelve el mismo `m` y `forgetCapture` no guarda. |
| Recorte | Si T2 se complica, sale solo T1. T2 no toca `core/`. |

## 11. Verificación

### Asserts nuevos (`selfcheck.ts`, tras CV11, con el `f` y el `ctx` de CV1)

`memoKey`, `localFood`, `isOtherDay` y `captureNorm` ya están importados.

```ts
ok(['el 3 de octubre corrí 5 km', 'el tres de octubre corrí 5 km', 'on October 3rd I ran 5 km', 'on the 3rd of may I read 10 pages', '3 octubre leí 20 páginas', 'may 3rd I ran 5 km']
  .every(t => f(t) === 'other-day') && memoKey('el 3 de octubre corrí 5 km') === null && localFood('el 3 de octubre 200 g de arroz', []).kind === 'other-day', 'CV16 fechas con número y mes → otro día')
ok(['3 de 5', '3x5 press banca', '1/2 manzana', 'I may run 5 km', 'I march 3 km', 'corrí 5 km en octubre', '80kg bench press 5 reps'].every(t => !isOtherDay(captureNorm(t))) &&
  f('corrí 5 km') === 'tracker/running/5/null', 'CV17 cantidades y meses sueltos no son fecha')
```

No cambia ningún assert existente.

### Tests de UI (`App.test.tsx`)

**U-C5b** (junto a U-C5): sin clave, `setVoz('el 3 de octubre corrí 5 km')` → «Dictar» → sale el aviso C6 y localStorage no cambia (mismo patrón que U-C5).

**U-M4** (junto a U-M2):
1. Preparar:
   - Clave puesta.
   - `fetch` simulado que devuelve un `tracker`, partiendo de `legPress`: `{ ...legPress, kind: 'tracker', exerciseId: 'none', weight: null, reps: null, trackerId: 'running', amount: 5, amountUnit: 'km', unitWord: 'km' }`.
   - Una frase que el dispositivo no resuelva, p. ej. «salí a trotar 5 km». Si el dispositivo la resuelve (`fetch` no se llama), cambiar la frase hasta que la llamada ocurra.
   - Sembrar en `MEMO` una entrada ajena: `{ k: 'maquina piernas', kind: 'gym', id: 'leg-press' }`.
2. Dictar la frase. Comprobar que `fetch` se llama una vez y que la memoria tiene dos entradas.
3. `go('HERO')` y pulsar el botón `/^Deshacer 5 km/` de Running.
4. Con `vi.waitFor`, comprobar que `memoEntries()` solo contiene `maquina piernas` y que el neto de Running es 0.

### Comandos (desde `app/`)

- `npm run build`, `npm run lint` y `npm test` en verde en cada tarea.
- `[selfcheck] done` sin fallos en `npm run dev`.
- `npm run e2e` no hace falta en local porque la UI no cambia; lo pasa la CI.

### Checklist manual
1. Sin clave, dictar o escribir en «Nuevo» «el 3 de octubre corrí 5 km» → sale el aviso C6 y no se guarda nada. «corrí 5 km» → se guarda hoy.
2. En Comida, «Dictar comida» con «el 3 de octubre 200 g de arroz» → sale el aviso de otro día y no se guarda nada. «1/2 manzana» se sigue apuntando.
3. Con clave, dictar una frase de hábito que resuelva Haiku. Ir a HERO y pulsar «Deshacer» en ese registro. Al repetir la frase, se vuelve a llamar a Haiku (en DevTools → Red sale la petición a `api.anthropic.com`).
4. Recargar y deshacer un registro anterior de la captura: no da error y la frase no se olvida, como está documentado.

## 12. Handoff para Claude Code

1. En la rama `cycle-43`, leer esta spec y el código que toca:
   - `capture.ts` (l. 52-62);
   - `memory.ts` (`memoKey`, `forget`);
   - `App.tsx` (l. 325-341);
   - `CaptureView.tsx` (l. 99-217).
2. Un commit por tarea:
   - T1: `feat(voz): fechas con número y mes cuentan como otro día (C6)`.
   - T2: `feat(voz): deshacer desde misiones olvida la frase de la captura`.
   - T3: `docs: ciclo 43 (fechas por voz y olvidar al deshacer)`.
3. No tocar `OTHER_DAY_WORDS`, los asserts existentes ni `storage.ts`. Si falla un assert existente, se arregla el regex, no el assert.
4. En cada tarea, ejecutar `npm run build && npm run lint && npm test` desde `app/` antes del commit. Sin push: lo decide el orquestador tras el review.
