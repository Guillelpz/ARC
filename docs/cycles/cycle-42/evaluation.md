# Evaluación — ciclo 42

He comprobado en el código de la rama `cycle-41`, con T4 ya en el árbol, cada línea que se cita.

| id | veredicto | coste | riesgo | motivo |
|---|---|---|---|---|
| P42.1 | APROBAR CON CAMBIOS | S | bajo | El problema existe: `requestPersist` solo se pide al exportar (`App.tsx:399`) y «Tus datos» no muestra el estado. El cambio de `[screen]` deja la medida vieja tras importar o borrar en Inicio. |
| P42.2 | APROBAR CON CAMBIOS | S | bajo-medio | (a) es real (`capture.ts:61`); «N/M» choca con fracciones («1/2 manzana») y «may/march» con verbos ingleses. (b) es real (`CaptureView.tsx:195`). |
| P42.3 | APROBAR CON CAMBIOS | XS | bajo | Es real: `add` repone Dieta en `App.tsx:247` y solo avisa para Gym (`:248`). El texto no se puede reutilizar tal cual porque `KEPT_TEXT` es una constante de Gym. |
| P42.4 | POSPONER | M | medio | Ninguna queja de uso real. Además, «conservar el local» descartando el alimento entrante dejaría huérfanos los `foodId` del log (`recentFoods`/`frequentFoods`). |

## Cambios pedidos

**P42.1**
- Llamar a `requestPersist()` desde el primer guardado hecho con un gesto, nunca al arrancar: en Firefox sale un diálogo, como avisa el comentario de `App.tsx:399`. Una vez por sesión basta, porque la función ya comprueba `persisted()` antes de pedir.
- Para medir el espacio, no basta con `[screen]`: importar, fusionar, recuperar y «Borrar todo» se hacen desde Inicio (`HomeView.tsx:316-337`). Medir al entrar en Inicio y además llamar a `setUsage(storageUsage())` en esos cuatro handlers.
- Texto prudente: «El navegador ha aceptado protegerlos», no «Protegidos». `persist()` no garantiza que WebKit no aplique su límite de 7 días.
- iOS sin instalar: no hay helper `isIOS`. Usar `navigator.standalone === false`, que solo está definido en Safari de iOS e iPadOS. Así se evita mirar el UA, y en iPadOS el UA dice Mac.
- El estado de `persisted()` es asíncrono y vive en un `useState` de App o de HomeView. No se guarda. Test de UI con `navigator.storage` simulado en sus tres casos: `true`, `false` y sin API (sin API no se muestra la línea).

**P42.2**
- (a) Una fecha solo cuenta como otro día si lleva número y mes juntos: «el 3 de octubre», «3 octubre», «october 3», «on the 3rd of may» o «may 3rd». Fuera «N/M» y los meses sueltos.
- (a) No añadir meses a `OTHER_DAY_WORDS`. Ese conjunto quita palabras al buscar un hábito nuevo (`capture.ts:116`), y «may» o «march» se perderían. Basta con el regex.
- (a) Asserts CV nuevos:
  - «el 3 de octubre corrí 5 km» → otro día;
  - «3 de 5», «3x5 press banca», «1/2 manzana» e «I may run 5 km» → sin cambios.
- (a) En el prompt de captura (`haiku.ts:137`) y en el de comida (`:146`), añadir «el 3 de octubre» a los ejemplos.
- (b) Guardar, en un `useRef` de App, un mapa id del evento → frase que llena `captureAdd`. En `undo` (`App.tsx:318`), si `e.id` está en el mapa, llamar a `forgetCapture`. La propuesta dice a la vez «el último» y «el mapa»: elegir el mapa. Solo cubre hábitos. Deshacer series en Gym o entradas en Comida queda fuera; dejarlo anotado en un comentario `ponytail:`.

**P42.3**
- Hacer que el texto dependa del tracker: `keptText(trackerId)`, o `KEPT_DIET_TEXT`, en `liveText.ts`. Usarlo en `MissionsView.tsx:75` y en el `role="status"` de `App.tsx:511`.
- Ampliar la condición de `:248` a `DIET_TRACKER`. No cambia `dietSync`, y FD7 se queda como está.
- Test de UI hermano del de T4 (`App.test.tsx:896`). Requiere T4 mergeado.

**P42.4** (si se retoma)
- Al fusionar, añadir los dos alimentos y avisar del conflicto, sin borrar ninguno. Hoy `foodByRef` ya prefiere el que no está archivado.
- La afirmación «`mergeLog` deja duplicados» no es exacta: los alimentos se fusionan por id en `merge.ts:100`, no en `mergeLog`.
- Partirla: primero la ficha por ración en `parseOff` (`off.ts:61` solo lee `_100g`). Necesita un indicador en el borrador y el aviso en la revisión, que no se guarda.

## Ciclo recomendado

**Ciclo 42 = P42.1 + P42.3**, en ese orden. Las dos tocan App y la UI, son S/XS y no tocan `core/` salvo el texto. P42.3 entra cuando el ciclo 41 esté mergeado. Si no lo está, el ciclo 42 sale solo con P42.1.
Siguiente: P42.2 en el ciclo 43, porque toca `core/` y el selfcheck. P42.4 se queda pospuesta.

**Decisiones para el usuario**
1. ¿Vale pedir `persist()` en el primer guardado, aunque Firefox muestre su diálogo en ese momento? Si no, se deja solo al exportar y P42.1 se queda en la línea de estado.
2. ¿Vale que P42.2 detecte solo fechas con número y mes, sin «N/M»? Algunas fechas dictadas se guardarían hoy.
3. P42.4: ¿se pospone otra vez o se descarta? Sigue sin quejas de uso real.
