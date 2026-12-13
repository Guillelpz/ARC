# Análisis ciclo 41

## Entregado frente a lo especificado
- Entregado todo: A1 (aviso al reponer la sesión de Gym), `checkRoutine` + GY24 y editor de rutinas, partición de `GymView`, `classifyAI` movido a `haiku.ts` con la clave del usuario (proxy de Vite, `__AI_PROXY__` y `ANTHROPIC_API_KEY` eliminados) y aviso de privacidad `manual` en «Escribir a mano». 329 tests en verde.
- Recorte/desviación: `GymView.tsx` quedó en 309 líneas (spec < 260).

## Deuda nueva
- Menores sin corregir: tamaño de `GymView`; aserción débil de «la copia no contiene `manual`» (solo `exportBackup([])`); `loadAiKey()` en el clic frente a `aiKey.hint` (sin acción).
- `ponytail:` nuevos: `liveText`/avisos repetidos con el mismo texto pueden no releerse (`App.tsx`); `GymStats` exporta tres tarjetas por el orden de la pantalla; `classifyAI` no muestra `aiError`, cae a heurística sin avisar.

## Fricción del proceso
- El reviewer halló un bloqueante de privacidad (P40.5): «Sin IA» recordado como `decided` hacía que un segundo `analyze()` enviara el texto a Anthropic. Costó una vuelta completa. El implementer debería, ante cualquier aviso de privacidad, listar todos los caminos que llegan a la llamada y probar «rechazar, volver, repetir».
- Los datos de `ESTADO-ACTUAL.md` (sincronía entre pestañas, `capture.e2e.ts`) quedaron desfasados y los detectó el strategist; el implementer debe revisar §3/§5 en T7.

## Huecos y riesgos para el ciclo 42 (P42.1 + P42.3)
- P42.1: `usage` se mide en un efecto con `screen === 'home'` y dependencias `[screen, events, custom, gym, food]`; el cambio de `setUsage` tras importar/fusionar/recuperar/borrar ya está cubierto por esas dependencias, pero la evaluación pide llamarlo explícitamente: comprobar que no se duplica. El `ponytail:` de >3 MB sigue vigente.
- P42.3: `KEPT_TEXT` y su nota de 3,2 s (T4) están ligados a Gym en `liveText.ts`, `MissionsView` y el `role="status"` de `App.tsx`; hay que parametrizarlos por tracker. `setKept(null)` ya se limpia en reset/importar/fusionar/recuperar: mantenerlo.
- Sigue pendiente P42.2 (fechas dictadas, olvidar la frase al deshacer): en `ESTADO-ACTUAL.md` §5 queda anotado.
