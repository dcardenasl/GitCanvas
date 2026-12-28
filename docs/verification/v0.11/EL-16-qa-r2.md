## Veredicto: PASS

**Tarea:** EL-16
**Revisión:** 2
**Baseline revisado:** `2c6fbb5..e18c18f` (SHA entregados por el runner; no verificados por QA)
**Alcance:** Criterios C1 y C2 del plan EL-16 (diagnóstico de la prueba intermitente de stash y actualización de la verificación v0.11). Revisión del diff de `e2e/stash.spec.ts` y del estado de `docs/verification/v0.11.md`.

### Contexto recibido

- Plan y aceptación: paquete DCL EL-16. Criterios C1 y C2 tal como constan en la matriz generada por el runner (`resultado_mecanico: PASS` en ambos).
- Diff y baseline: diff `@texto-literal-1`, que solo modifica `e2e/stash.spec.ts`. Baseline `2c6fbb5`, commit revisado `e18c18f`.
- Contexto adicional del entorno QA: lectura de archivos del worktree (`e2e/stash.spec.ts`, `docs/verification/v0.11.md`, `src/components/StashView/StashSection.tsx` mediante búsqueda). No se ejecutó ningún comando. No se usó `git`.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | la prueba registra el diagnóstico cuando faltan las filas y comprueba el buscador vacío; Pruebas: `grep -q 'stash-row-missing' e2e/stash.spec.ts && npm run typecheck:e2e`. | Salida del runner: `grep -q 'stash-row-missing' e2e/stash.spec.ts && npm run typecheck:e2e` código 0 (PASS). Código revisado: (a) `e2e/stash.spec.ts:240` `await expect(input).toHaveValue("");` y `:241` `await expect(browser.$("[data-stash-row]")).toExist();`, en la prueba «searches beyond the first page…» (`:221`), comprueban el buscador vacío y el regreso de las filas. (b) `e2e/stash.spec.ts:255-271` (prueba «fits 940 by 600…», `:245`): el `waitForExist({ timeout: 20_000 })` de `:256` se conserva sin cambios; en el `catch`, `:267-269` emite `console.log` con la marca `stash-row-missing` más `theme`, `language`, `search` y `section`; `:270` vuelve a lanzar el error original (`throw error`). (c) Los selectores coinciden con la app: `.sidebar input[type=search]` (`src/components/StashView/StashSection.tsx:49`) y `.stash-section` (`:58`). | PASS | no |
| C2 | la verificación declara la cifra nueva y mantiene el límite pendiente; Pruebas: `grep -q '48 corridas' docs/verification/v0.11.md && npx vitest run src/docs`. | Salida del runner: `grep -q '48 corridas' docs/verification/v0.11.md` código 0 y `npx vitest run src/docs` código 0 (`Test Files 3 passed (3)`, `Tests 19 passed (19)`). Contenido en el HEAD: `docs/verification/v0.11.md:38` «Todos los gates siguientes están **pendientes, sin evidencia**»; `:40` gate `V011-VERIFY-STASH-940x600` pendiente; `:41-42` «falló 2 veces en 48 corridas… (39 posteriores sin fallos, 14 de ellas con carga de CPU). La causa **no está identificada**». La cifra y el límite pendiente están declarados. Ver observación 1 sobre el origen del cambio. | PASS | no |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Ejecutado por el runner antes de QA (no por esta revisión). Salida adjunta: listado de binarios de prueba Rust (`Running tests/…`) y `Doc-tests gitcanvas_lib` / `gitcanvas_core`. El extracto no incluye líneas de resumen `test result`, así que no hay recuento de pruebas que citar. |
| `grep -q 'stash-row-missing' e2e/stash.spec.ts && npm run typecheck:e2e` | 0 | Ejecutado por el runner. `tsc --noEmit -p tsconfig.e2e.json` sin errores en la salida adjunta. |
| `grep -q '48 corridas' docs/verification/v0.11.md && npx vitest run src/docs` | 0 | Ejecutado por el runner. `Test Files 3 passed (3)`, `Tests 19 passed (19)`. |

Ninguno de estos comandos fue ejecutado por esta revisión.

### Hallazgos

- Ninguno.

### Observaciones no bloqueantes

1. **Origen de la cifra en C2.** El diff `@texto-literal-1` (`2c6fbb5..e18c18f`) no modifica `docs/verification/v0.11.md`, aunque el alcance lo incluye. La cifra «48 corridas» y el gate pendiente ya estaban en el baseline. C2 se cumple en el estado del HEAD, pero la entrega de EL-16 no aporta ese cambio al documento. Siguiente acción: el Mantenedor confirma que el texto del documento es el correcto y que se registró en un commit anterior; si la cifra debía añadirse en esta tarea, el Constructor lo indica en el diff.
2. **Captura del diagnóstico que puede enmascarar el error.** En `e2e/stash.spec.ts:258-266`, si `browser.execute` falla dentro del `catch`, el error original no llega a lanzarse y se pierde. Es un caso extremo y no afecta a los criterios. Siguiente acción: el Constructor puede envolver la lectura del estado en su propio `try` si lo considera necesario.
3. **Comportamiento en ejecución no demostrado.** C1 se verifica por texto y tipos (grep y typecheck), como define el plan. Ninguna salida adjunta ejecuta la prueba E2E ni muestra una línea `stash-row-missing` real.
4. **Límite V011-VERIFY-STASH-940x600.** Sigue abierto en `docs/verification/v0.11.md:40-44`. Esta tarea solo añade el diagnóstico; no identifica la causa.

## Límites y gates pendientes

- No ejecuté ninguna prueba, perfil ni comando `git`. Todas las salidas citadas son del runner.
- La prueba E2E de 940 por 600 no se ha ejecutado tras este cambio. Sin una captura real, no hay evidencia de que el diagnóstico se emita en un fallo.
- Gate propuesto `V011-VERIFY-STASH-DIAG` (para el Mantenedor): en macOS, ejecutar el caso de 940 por 600 hasta obtener una línea `stash-row-missing` con el tema, el idioma, el valor del buscador y el texto de la sección, o registrar un número de corridas sin fallos que lo sustituya.
- El límite `V011-VERIFY-STASH-940x600` se mantiene pendiente, sin causa identificada.
- Gate existente `V011-VERIFY-E2E-NATIVO` (suite E2E completa): sin cambios en esta revisión.

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "e2e/stash.spec.ts:240-241 (prueba «searches beyond the first page…», línea 221: toHaveValue(\"\") y toExist() de filas); e2e/stash.spec.ts:255-271 (catch con console.log 'stash-row-missing' y throw error; waitForExist timeout 20_000 sin cambios en :256); selectores verificados en src/components/StashView/StashSection.tsx:49 y :58; salida del runner: grep y npm run typecheck:e2e código 0", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "docs/verification/v0.11.md:38 (gates pendientes sin evidencia), :40-42 (V011-VERIFY-STASH-940x600, «2 veces en 48 corridas», «causa no está identificada»); salida del runner: grep '48 corridas' código 0 y npx vitest run src/docs código 0 (19 passed). El diff no modifica este archivo (ver observación 1)", "accion": "ninguna"}], "hallazgos": []}
```
