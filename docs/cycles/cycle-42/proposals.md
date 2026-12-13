# Propuestas — ciclo 42

Contexto: el ciclo 41 (rutinas editables, partir `GymView`, aviso al reponer la sesión de Gym y «Escribir a mano» con Haiku) está en implementación y no se repite aquí. Ninguna propuesta pide backend ni dependencias de runtime. Fuentes: análisis y review del ciclo 40, `STATE.md`, `ESTADO-ACTUAL.md` §3-§4 y el código citado.

## P42.1 — Proteger el almacenamiento y decir si los datos están a salvo (`calidad`)
- Problema: los datos solo viven en localStorage y `requestPersist()` solo se pide al exportar (`storage.ts:523`, llamado desde el export). Un usuario que no exporta nunca pide almacenamiento persistente. En Safari sin instalar la PWA, WebKit puede borrar los datos tras 7 días sin uso. «Tus datos» no muestra nada de esto (ESTADO §4, Persistencia: «persist es solo petición»). Además, desde el ciclo 40 `App.tsx:132` vuelve a medir el espacio con cada cambio de `events`/`custom`/`gym`/`food` en Inicio (menor del review del ciclo 40).
- Propuesta: pedir `persist()` también la primera vez que se guarda un dato real, no solo al exportar. Añadir en «Tus datos» una línea de estado: «Protegidos por el navegador» o «El navegador puede borrarlos: exporta una copia», con `navigator.storage.persisted()`. Si es iOS y la app no está instalada, añadir «Instálala en la pantalla de inicio para que Safari no la borre» (`isStandaloneApp` ya existe en `speech.ts`). De paso, medir el espacio solo al entrar en Inicio (`[screen]`), como ya dice el `ponytail:`. Test de UI con `navigator.storage` simulado. NO: copias automáticas, purgar copias selladas (D3 sigue vigente), ni cambiar el recordatorio de 14 días.
- Valor: alto, porque reduce el riesgo de perder datos, que hoy no ve nadie. / Coste: S / Riesgo: bajo. `persist()` puede devolver `false` y solo se informa.
- Requiere: nada.
- Depende de: —

## P42.2 — Voz: fechas explícitas como «otro día» y olvidar la frase al deshacer desde misiones (`deuda`)
- Problema: (a) `isOtherDay` usa una lista cerrada y no detecta fechas (`capture.ts:61`, `ponytail:`). Sin clave o con Haiku caído, «el 3 de octubre corrí 5 km» se guarda hoy, aunque la regla C6 dice que una frase de otro día no se guarda. Es un dato en el día equivocado. (b) Deshacer desde la pantalla de misiones no olvida la frase aprendida (`CaptureView.tsx:195`, `ponytail:`). La memoria O1 sigue mandando esa frase al mismo destino aunque el usuario la haya corregido (es la segunda mitad de P39.2, pospuesta, sin las métricas).
- Propuesta: (a) ampliar `OTHER_DAY_RE` con fechas «el N de <mes>», «N/M», «on the 3rd», «October 3» y meses ES/EN, sin confundirlas con cantidades («3 de 5», «3x5»). Hay que añadir sus palabras a `OTHER_DAY_WORDS`. Asserts CV nuevos que incluyan una frase con fecha y otra de series que no debe cambiar. Revisar `FOOD_SYSTEM`/captura en `haiku.ts` para que el prompt cite fechas. (b) al deshacer un evento cuyo id coincide con el último guardado por la captura, llamar a `forget` con su texto. Para eso hace falta guardar, solo en memoria de sesión, el mapa id → frase. NO: guardar en otro día por voz, métricas de Haiku (P39.2 se queda pospuesta en esa parte), ni parsear la fecha para usarla.
- Valor: medio. Evita registros en el día equivocado y deja que el usuario corrija la memoria. / Coste: S / Riesgo: bajo. Los falsos positivos solo hacen que no se guarde y salga el aviso de C6.
- Requiere: nada (sin cambio de reglas: aplica C6 tal como está).
- Depende de: —

## P42.3 — Dieta: avisar cuando el «−» repone el +1 automático (`producto`)
- Problema: con las kcal del día en rango, el «−» o el «Deshacer» de la tarjeta Dieta vuelve a crear `dieta-auto-<día>` en el mismo guardado y no dice nada (`App.tsx:247`). El total no baja y parece un fallo. El ciclo 41 añade este aviso solo para Gym (`setKept`, `App.tsx:248`). La spec del ciclo 41 deja fuera de forma explícita «avisos al reponer la Dieta» (§1).
- Propuesta: reutilizar `setKept` y el mismo patrón de T4 (línea visible en la tarjeta y `liveText`) con el texto «Las kcal de ese día están en rango: Dieta se mantiene.». Añadir un test de UI hermano del de T4. NO: cambiar la regla de `dietSync` ni dejar retirar el automático a mano.
- Valor: medio. Cierra la misma confusión que T4 en el otro tracker automático. / Coste: S / Riesgo: bajo.
- Requiere: nada.
- Depende de: ciclo 41 (T4) mergeado.

## P42.4 — Open Food Facts: fichas solo por ración y EAN duplicados al fusionar (`deuda`, retoma P40.3)
- Problema: `parseOff` solo lee valores `_100g` (`off.ts:61`). Un producto con solo `_serving` sale «incompleto» y obliga a teclearlo a mano (menor del ciclo 33, ESTADO §4 Comida). Además, `mergeLog` puede dejar dos alimentos propios con el mismo `ref`/EAN si sus ids difieren, y `foodByRef` lo tolera sin avisar. No ha cambiado nada desde que se pospuso: se vuelve a proponer porque es la deuda de Comida más antigua que afecta a datos y el usuario no la rechazó.
- Propuesta: si faltan los `_100g` y hay `_serving` con `serving_quantity` en g/ml, convertir a 100 g/ml y marcarlo en la revisión («calculado desde la ración»). Al fusionar, si dos alimentos propios comparten EAN, conservar el local y avisar como en los conflictos de platos. Asserts FI y M nuevos; `off.test.ts` con una ficha solo por ración. NO: búsqueda OFF por texto (I5), ni reescribir entradas pasadas (son instantáneas).
- Valor: medio. Menos alimentos tecleados a mano y sin duplicados silenciosos. / Coste: S-M / Riesgo: bajo. Toca `merge.ts`: no puede relajar M1-M8.
- Requiere: nada.
- Depende de: —
