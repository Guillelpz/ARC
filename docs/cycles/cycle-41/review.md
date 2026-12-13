# Review ciclo 41

Veredicto: **APROBADO** (segunda vuelta: el bloqueante 1 queda corregido en 9296ce1; `choice: 'ai'|'local'|null'`, `analyze` usa `run(false)` con `local`, test nuevo «Sin IA, Volver y analizar de nuevo». `onClassify` es el único camino a `classifyAI` y solo se llama desde `run`; no quedan otros envíos sin aviso. 329/329 según el orquestador.)

Build, lint y test en verde según el orquestador (328/328). Revisado `main...cycle-41` contra `docs/TECH_SPEC-ciclo41.md`, sin `docs/cycles/cycle-42/*` ni `STATE.md`.

## Hallazgos

### Bloqueante

1. `app/src/components/UnknownView.tsx:56` (`analyze`) y `:44`: privacidad P40.5. Tras elegir «Sin IA», `decided` queda en `true` y `aiCfg.notice` sigue siendo `true` (no se guardó `manual`). En la siguiente llamada a `analyze()` (pulsando «Volver» en el paso propuesta, o tras el reinicio de la línea 87, que no restablece `decided`) se ejecuta `run(true)`. El texto sale entonces hacia Anthropic sin que se haya aceptado el aviso. La spec exige que «Sin IA» no se envíe nada y que la clave solo se use tras «Entendido». Corrección: guardar la decisión como `'local' | 'ai' | null` y, con `'local'`, llamar a `run(false)`. O bien no recordar «Sin IA» y volver a mostrar el panel. Añadir un test: «Sin IA», «Volver», volver a analizar, y `fetch` sigue sin llamarse.

### Importante

Ninguno.

### Menor

1. `app/src/components/GymView.tsx` queda en 309 líneas (spec: <260). `GymStats.tsx` exporta tres componentes. Es una desviación de tamaño sin efecto de comportamiento; aceptable.
2. `App.test.tsx:921`: «la copia exportada no contiene `manual`» se cubre con una aserción sobre `exportBackup([], ...)` en vez de un test de UI. Es débil, ya que con datos vacíos no prueba nada sobre el almacenamiento; aceptable porque `FOOD_PRIVACY_KEY` no pasa por `exportBackup`.
3. `App.tsx` (`onClassify`): la clave se lee con `loadAiKey()` en el clic, mientras que `notice` usa `aiKey.hint`. Si la clave se borra en otra pestaña, queda coherente (sin clave, heurística). Sin acción.

## Comprobado y correcto

- A1: nota de 3,2 s en la tarjeta Gym y `KEPT_TEXT` en el `role="status"`; `setKept(null)` en reset, importar, fusionar y recuperar.
- `checkRoutine` y GY24 según §7.1; upsert por id; editor con los `aria-label` y los textos de la spec.
- `classifyAI` en `haiku.ts` con `postHaiku`, sin clave o sin conexión no hay llamada; `clean()` y recorte; proxy, `__AI_PROXY__` y `ANTHROPIC_API_KEY` eliminados (grep vacío fuera de la spec).
- `manual` en `FoodPrivacy` queda fuera de copias (clave aparte); la clave de Anthropic nunca entra en copias.
- Ningún assert existente relajado.
