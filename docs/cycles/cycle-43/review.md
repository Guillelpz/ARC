# Review ciclo 43

Veredicto: APROBADO

Hallazgos: 0 bloqueantes, 0 importantes, 3 menores. (build/lint/test los verificó el orquestador: 341/341; no repetidos.)

## Verificación
- Regex (`capture.ts:53-63`) conforme a la spec §7.1. Unidades sin caracteres especiales, interpolación segura. Casos de CV17 (3x5, 1/2 manzana, may/march con unidad, "en octubre") no disparan. Un falso positivo solo muestra el aviso C6: no se guarda nada ni se pierde dato.
- Asserts existentes no tocados (el diff de `selfcheck.ts` son 4 líneas añadidas, CV16/CV17, sin borrados).
- `undo` (App.tsx:331) solo olvida si el id está en `capturedRef`; solo `captureAdd` lo rellena con uuid de hábito. Gym (`undoGym`) y Dieta (`dietSync`) no pasan por ahí. `forget` de frase no aprendida es no-op.
- Prompts y `ponytail:` actualizados; CaptureView pasa `cmd.text`/`res.text` en las tres llamadas.

## Menores
1. `capture.ts:56` "mes + número" solo se protege con unidades/series: "may 3 eggs", "march 20 pushups" o "mayo 2 vasos" cuentan como otro día (solo aviso). Aceptado por el usuario; documentable.
2. `App.tsx:331` si la misma frase se capturó dos veces y se deshace una, se olvida la memoria aunque la otra siga viva (se reaprende en la siguiente captura; inocuo).
3. `capturedRef` no se limpia para eventos nunca deshechos (crece solo en la sesión; irrelevante).
