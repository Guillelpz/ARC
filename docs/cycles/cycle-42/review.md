# Revisión ciclo 42

Veredicto: APROBADO

Hallazgos: 0 bloqueantes, 0 importantes, 3 menores.

Comprobado contra TECH_SPEC-ciclo42 (diff main...cycle-42). Build, lint y test los dio en verde el orquestador (339/339); e2e 23/23 según el implementer; no los he vuelto a ejecutar.

## Puntos vigilados
- persist() no se pide al cargar: el efecto de App.tsx:181-188 sale mientras los cuatro estados sean `===` a `loaded.*`. `loaded` está en un `useState(loadAll)`, así que el doble montaje de StrictMode conserva las mismas referencias. U-P1 comprueba que no se llama tras el render, aunque ningún test usa StrictMode.
- remeasure(): está en reset, importData, mergeData y restore, siempre tras los retornos tempranos (cancelar o fallo de backupCurrent). El efecto de medida va después de los de guardado y de useFood, así que mide lo ya escrito. Solo depende de [screen, usageTick].
- Aviso de Dieta: la condición es `amount<0 && extra.some(e=>e.amount>0)`; no salta al retirar. «Deshacer» pasa por `add` con amount<0 (App.tsx:331), así que queda cubierto.
- Textos: prudentes. «ha aceptado protegerlos… la copia exportada sigue siendo la garantía». La línea de iOS usa `navigator.standalone === false`, sin mirar el UA.
- U-S3 sin remeasure: no lo he ejecutado, para no tocar el código. Por lectura, el efecto solo depende de [screen, usageTick] y importar no cambia `screen`, así que sin `remeasure()` no se vuelve a medir y el test fallaría. El umbral es sólido: 3,4 M + más de 150 k supera el 70 %.
- Desviación de U-P1 («+» en HERO como segunda pulsación): aceptable. Prueba lo mismo, que no hay una segunda llamada.

## Menores
1. App.test.tsx (U-P1): ningún test cubre StrictMode. La garantía depende de la identidad de `loaded`. Añadir un render dentro de `<StrictMode>` sería barato.
2. App.tsx:185-188: un evento `storage` de otra pestaña cambia el estado y puede disparar persist() sin gesto. La spec lo acepta (§2); queda como riesgo conocido.
3. HomeView.tsx: `isIosBrowser()` se evalúa en cada render. Es inocuo.
