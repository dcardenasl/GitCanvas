## Veredicto: PARTIAL

**Tarea:** MV-20-1
**Revisión:** 1
**Baseline revisado:** `4ee7227..c80a552`
**Alcance:** Criterios C1–C4 del plan MV-20-1 (UTF-8 inválido como Binary, origen inválido por lado en stash, etapas de índice en conflicto y renombrado preparado en stash), sobre el SHA `c80a552b60e31e777ab53b127e5604bb3e365749`.

### Contexto recibido

- Plan y aceptación: MV-20-1, cuatro criterios con sus pruebas (`blob`, `stash_inspection`, `worktree`).
- Diff y baseline: diff entregado en el paquete. El checkout está en `c80a552b60e31e777ab53b127e5604bb3e365749`, sin cambios locales. El commit inicial del ciclo es `4ee722717b9399032667d422ca7e8d5c571cd33f`.
- Contexto adicional del entorno QA: en esta shell `npm` es un alias de pnpm y el proyecto declara `packageManager: npm@10.9.8`. El `npm run lint` literal falla por eso. Para el lint usé el binario npm real de nvm (v22.22.3). Ninguna otra alteración del entorno.
- Logs guardados en `/private/tmp/claude-501/-Users-davidcardenas-Developer-Tauri-GitCanvas-worktrees-MV-20-1/7a22e5dc-30df-44c8-bd0d-1d5d6d664db5/scratchpad/` (`npm_run_lint.log`, `npm_run_lint_realnpm.log`, `cargo_test_p_gitcanvascore_test_{blob,stash_inspection,worktree}.log`).

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV19-T1: UTF-8 inválido es Binary sin texto ni U+FFFD; expand dentro del presupuesto. Pruebas: `cargo test -p gitcanvas-core --test blob` | `cargo test -p gitcanvas-core --test blob` → código 0, `7 passed; 0 failed`. Pasan `invalid_utf8_is_binary_without_replacement_text_even_when_expanded` (continuación, truncado y overlong, con expand false y true: `omitted == Binary`, `text == None`, `bytes == len`) e `invalid_utf8_does_not_expand_into_replacement_text_or_bypass_byte_limits` (1 MiB inválido con expand → Binary sin texto; 32 MiB+1 con expand → `ResourceLimitExceeded`). | PASS | no |
| C2 | MV19-T2: origen inválido por lado devuelve status binary y text null. Pruebas: `cargo test -p gitcanvas-core --test stash_inspection` | `cargo test -p gitcanvas-core --test stash_inspection` → código 0, `25 passed; 0 failed; 1 ignored`. Pasa `invalid_utf8_on_each_stash_side_is_binary_without_text`: cubre (Staged, Saved) y (Unstaged, Previous) con expand true; asserta `omitted == Binary` y `text == None`. | PASS | no |
| C3 | MV19-T3: índice con etapas 1/2/3 y lecturas locales en conflicto sin texto. Pruebas: `cargo test -p gitcanvas-core --test worktree` | `cargo test -p gitcanvas-core --test worktree` → código 0, `20 passed; 0 failed`. `rejects_unresolved_index_conflicts` crea entradas de índice en etapas 1, 2 y 3 y asserta `status == Conflict`, `omitted == Conflict` y `text == None`. `reports_binary_invalid_utf8_and_resource_limits_consistently` asserta `status == Binary`, `omitted == Binary`, `text == None`. | PASS | no |
| C4 | MV20-T5: renombrado preparado usa `previous_path` desde HEAD para Anterior y path desde índice para Guardada. Pruebas: `cargo test -p gitcanvas-core --test stash_inspection` | La suite pasa (código 0), incluido `added_deleted_renamed_and_empty_files_resolve_both_sides_explicitly`, que verifica `old_path == "old.txt"` y `previous.path == "old.txt"`. Pero ese test usa `Mode::All` y un fixture con `base == index` (`Saved::new(&original, &original, &current, None)`), así que no distingue HEAD de índice. Ningún test ejercita un renombrado preparado (`Mode::Staged`) donde el path del índice difiera del de HEAD. El diff del commit tampoco modifica la lógica de renombrado en `src/`. | PARTIAL | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo, ejecutado por el runner antes de QA; no repetido) | 0 | Adjunto por el runner: `Finished test profile`, todos los binarios de tests del workspace compilados y ejecutados, `Doc-tests` sin error. |
| `npm run lint` (literal, en esta shell) | 1 | `[ERROR] This project is configured to use npm`. Causa: alias de `npm` a pnpm en la shell. No es un fallo del código. |
| `/Users/davidcardenas/.nvm/versions/node/v22.22.3/bin/npm run lint` (binario npm real; sustituye al literal solo para el lint) | 0 | `eslint . --max-warnings=0` sin errores ni advertencias. |
| `cargo test -p gitcanvas-core --test blob` | 0 | `7 passed; 0 failed; 0 ignored` |
| `cargo test -p gitcanvas-core --test stash_inspection` | 0 | `25 passed; 0 failed; 1 ignored` |
| `cargo test -p gitcanvas-core --test worktree` | 0 | `20 passed; 0 failed; 0 ignored` |
| `npm test` (solo como parte del perfil completo) | — | No ejecutado por QA; el resultado es el del perfil adjunto. |

### Hallazgos

- **Media (C4, evidencia insuficiente):** no hay prueba que verifique que, en un renombrado preparado, el lado Anterior toma `previous_path` desde HEAD y el lado Guardada toma el path desde el índice. El único test de renombrado usa `base == index` y `Mode::All`. Impacto: el criterio C4 no está demostrado y no puede declararse PASS. Siguiente acción: el Constructor añade un test de stash con `Mode::Staged` donde el índice renombre un archivo respecto a HEAD (path de HEAD distinto del path del índice), y asserta ambos lados. Esto es un hueco de evidencia, no un incumplimiento demostrado; por eso no es bloqueante.
- **Baja (entorno, no de código):** el `npm run lint` literal sale con código 1 en esta shell porque `npm` está aliado a pnpm, y el proyecto exige npm. Con el binario npm real el lint pasa. Impacto: la cadena literal `npm test && npm run lint && …` no queda verde en esta shell. Siguiente acción: revisar el alias de `npm` en el entorno de ejecución del runner. No afecta al veredicto de código.
- **Observación fuera de aceptación:** el mensaje del commit dice «rename origins», pero el diff no contiene cambios de renombrado en `src/` ni en tests de renombrado. Lo registro como dato. No cuenta como bloqueo.

## Límites y gates pendientes

- **Gate propuesto `V20-1-VERIFY`:** añadir y ejecutar un test de renombrado preparado en `Mode::Staged` con path de HEAD distinto del path del índice, verificando `previous.path` (HEAD) y `saved` path (índice). Bloquea el PASS de C4.
- **Límite de C2:** el test asserta `omitted == Binary` y `text == None`. No hay ninguna aserción sobre un campo llamado `status` en la respuesta de stash. Si el plan exige ese campo, falta esa verificación explícita.
- **Límite de la suite `stash_inspection`:** tiene 1 test ignorado (`ignored`). No lo revisé ni es parte de los criterios citados.
- **Lint:** verificado solo con el binario npm real; el literal devolvió código 1 por el entorno. No ejecuté `pnpm run lint`, porque el proyecto no usa pnpm.
- **No ejecutado por QA:** `npm test` por separado (cubierto por el perfil adjunto), y el perfil completo, que no repetí por instrucción del paquete.

C1: PASS
C2: PASS
C3: PASS
C4: PARTIAL
