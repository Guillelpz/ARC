# Análisis ciclo 42

## Entregado frente a lo especificado
- P42.1: `persist()` se pide en el primer guardado (no al cargar), el estado se muestra en «Tus datos» con el aviso de Safari sin instalar, y el espacio se mide al entrar en Inicio y tras importar/fusionar/recuperar/borrar (T1, T2).
- P42.3: aviso cuando el «−» (y «Deshacer») repone la Dieta (T3). T4: documentación.
- Sin recortes. Revisión APROBADO a la primera: 0 bloqueantes, 0 importantes, 3 menores. Tests 339/339, e2e 23/23 (según implementer).

## Deuda nueva
- Menores sin corregir: (1) ningún test de U-P1 usa `<StrictMode>`; la garantía de «no persist al cargar» depende de la identidad de `loaded`. (2) Un evento `storage` de otra pestaña puede disparar `persist()` sin gesto (aceptado en spec §2). (3) `isIosBrowser()` se evalúa en cada render (inocuo).
- `ponytail:` nuevos: medir el espacio solo al entrar en Inicio y tras operaciones de copia (lo apuntado en Inicio no se remide hasta volver); `persist()` es solo petición y Safari borra tras 7 días sin uso (la garantía es exportar).

## Fricción del proceso
- Ninguna relevante. Único coste: el revisor no pudo ejecutar U-S3 sin `remeasure()` para no tocar el código; lo validó por lectura.

## Huecos para el siguiente ciclo
- P42.2 (fechas por voz y olvidar la frase al deshacer) pasa al ciclo 43 con los cambios de `cycle-42/evaluation.md`; P42.4 pospuesta.
- Sigue sin purga de `.backup.<stamp>` ni compactación del log; con la medida solo al entrar en Inicio, el aviso del 70 % puede llegar tarde en sesiones largas.
- Barato de cerrar de paso: el test con StrictMode (menor 1).
