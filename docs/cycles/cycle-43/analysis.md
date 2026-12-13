# Análisis ciclo 43

## Entregado frente a lo especificado
- (a) Fechas con número y mes («el 3 de octubre», «may 3rd») cuentan como otro día en captura y «Dictar» de Comida (C6, en el dispositivo, antes de Haiku). CV16/CV17 y U-C5b.
- (b) Deshacer desde misiones u «Hoy» olvida la frase aprendida (`capturedRef` en App). U-M4.
- Recortado según spec: «N/M», meses sueltos, ordinales/«uno» en palabra, abreviaturas de mes, olvido desde Gym/Comida. Aprobado a la primera; 341 tests.

## Deuda nueva
- Menores: «mes + número» con cosas no listadas («may 3 eggs») da falso positivo (solo aviso); doble captura de la misma frase y un deshacer olvida ambas; `capturedRef` sin limpieza.
- `ponytail:` nuevos: mapa solo en sesión y solo hábitos (tras recargar o desde Gym/Comida no olvida); fechas solo con nombre de mes completo.

## Fricción del proceso
Ninguna relevante: spec precisa (con regex y casos) y una sola pasada de review. La spec fijaba números de línea que se desfasan; basta con nombrar símbolos.

## Huecos para un ciclo 44
- Fechas sin cubrir que siguen guardándose hoy en silencio: «N/M», «el primero de mayo», «el uno de mayo», abreviaturas («3 oct»). Dato real de uso decidiría si compensa.
- Voz sigue sin poder guardar en otro día: solo avisa. Si el aviso C6 se dispara mucho, valorar parsear la fecha.
- Métricas de Haiku (P39.2) y P42.4 pospuestas; sin datos de cuántas capturas caen en O3/O1/Haiku.
- Olvido de memoria al deshacer en Gym/Comida sigue sin simetría.
