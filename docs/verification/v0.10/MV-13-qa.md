## Veredicto: PARTIAL

**Tarea:** MV-13
**Revisión:** no indicada en el paquete (el diff contiene los informes previos `MV-13-qa.md`, `-r2.md` y `-r3.md`, que no usé como evidencia)
**Baseline revisado:** `93b4d96..ec264ea`
**Alcance:** lado anterior de cambios locales de texto (núcleo `gitcanvas-core`, IPC en `src-tauri`, bindings y wrapper TS). Casos 39, 41, 57 y 58 de la matriz. Solo se ejecutaron los comandos entregados en el paquete.

### Contexto recibido

- Plan y aceptación: el campo `aceptacion` solo trae el encabezado de MV-13 y la lista «Casos 39, 41, 57, 58». **No llegó el texto de los criterios de cada caso.** No leí el plan del repositorio, porque el paquete indica contexto limpio.
- Diff y baseline: `git diff --stat 93b4d96 HEAD`, 12 archivos, +1159/−44. Incluye código Rust, bindings, wrapper TS y los documentos de QA previos. `HEAD` es `ec264ea`.
- Contexto adicional del entorno QA: `npm` está aliasado a `pnpm`. El primer intento de `npm test` falló por ese alias y no ejecutó la suite. Lo repetí con `command npm`, sin cambios de código. El árbol de trabajo estaba limpio antes y después de la revisión (`git status --short` vacío).

### Criterios de aceptación

Sin el texto de la matriz no puedo contrastar ningún criterio. Abajo figura, para cada caso, qué prueba del diff parece cubrirlo. Esas pruebas **no las ejecuté**, así que ninguna cuenta como evidencia.

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| Caso 39: lectura de versión anterior y guardada (staged/unstaged) | Prueba existente en el diff, no ejecutada: `reads_previous_and_saved_text_versions_for_staged_and_unstaged_changes` (`crates/gitcanvas-core/tests/worktree.rs`) y `worktree_content_command_accepts_previous_and_defaults_to_saved` (`src-tauri/src/repository_tests.rs`) | NO VERIFICADO |
| Caso 41: revisión caducada y relectura | Pruebas existentes en el diff, no ejecutadas: `stale_revision_is_rejected_for_worktree_content`, `stale_content_revision_can_be_retried_with_the_updated_revision` y `worktree_content_ipc_rejects_stale_revision_then_reads_updated_content` | NO VERIFICADO |
| Caso 57: estados tipados (conflicto, intent-to-add, binario, TooLarge) en ambos lados | Pruebas existentes en el diff, no ejecutadas: `rejects_unresolved_index_conflicts`, `returns_typed_intent_to_add_without_reading_its_placeholder_blob`, `reports_binary_invalid_utf8_and_resource_limits_consistently`, `staged_blob_limits_are_checked_before_reading_the_content`, `worktree_content_ipc_returns_previous_conflict_and_too_large_statuses`, `worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses` | NO VERIFICADO |
| Caso 58: renombre con `previous_path` distinto de `path` | Prueba existente en el diff, no ejecutada: `previous_rename_reports_conflict_on_previous_path_before_reading_head` y la prueba de lectura con `previous_path: "old.md"` | NO VERIFICADO |
| Controles negativos y de recursos (paso 3) | Pruebas existentes en el diff, no ejecutadas: `rejects_traversal_absolute_paths_and_external_symlinks` y los casos de límite de tamaño y binario | NO VERIFICADO |
| Comandos entregados: `npm test` y `npm run lint` | Ver Suites | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` (primer intento, con alias) | 1 | «This project is configured to use npm. For help, run: pnpm help run». No ejecutó la suite. |
| `command npm test` | 0 | `Test Files 108 passed (108)`, `Tests 1000 passed (1000)`. |
| `command npm run lint` | 0 | `eslint . --max-warnings=0` sin errores ni avisos. |

### Hallazgos

1. **Alto. La matriz no llegó al paquete.** Evidencia: `aceptacion` contiene solo el encabezado y los números de caso (39, 41, 57, 58), sin texto de criterios. Impacto: no puedo recorrer la matriz caso por caso ni confirmar cobertura o resultados. Por eso el veredicto es PARTIAL y no PASS. Siguiente acción: entregar el texto de los casos 39, 41, 57 y 58 en un nuevo paquete.

2. **Medio. El núcleo Rust no tiene evidencia de ejecución.** Evidencia: el diff cambia `worktree.rs` (+182/−), `tests/worktree.rs` (+454), `repository_tests.rs` (+288) y `side_effect_audit.rs`, pero `comandos` solo incluye npm. Impacto: el PASS de npm no dice nada sobre compilación, lint de Rust ni sobre las pruebas de crate e IPC. Siguiente acción: entregar los comandos cargo que el plan exija (por ejemplo `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test -p gitcanvas-core --test worktree` y `cargo test -p gitcanvas --lib`), o confirmar que no son obligatorios.

3. **Medio. Un hallazgo de la revisión r3 parece contradicho por el diff (no lo ejecuté).** `MV-13-qa-r3.md`, hallazgo 2, afirma que el conflicto en el lado no preparado (`side: unstaged`) no tiene prueba. En `tests/worktree.rs`, dentro de `rejects_unresolved_index_conflicts`, hay un bucle sobre `[ContentVersion::Saved, ContentVersion::Previous]` con `side: WorktreeSide::Unstaged` que espera `WorktreeContentStatus::Conflict`. Impacto: el hallazgo de r3 podría ser incorrecto, y el cambio de contrato (en `worktree.rs`, `path_conflicted || previous_path_conflicted` devuelve `Conflict` también en el lado no preparado, donde antes se leía el disco) está cubierto en el diff, pero sin ejecutar. Siguiente acción: ejecutar esa prueba cuando se entreguen los comandos cargo, y decidir si el cambio de contrato es el esperado.

4. **Informativo. Fallo del entorno, no del código.** El primer `npm test && npm run lint` terminó con código 1 por el alias de `npm` a `pnpm`. Lo repetí con `command npm`, con los mismos scripts.

5. **Informativo. Afirmaciones de documentos del diff no verificadas.** `TASKS.md` marca MV-13 como `[x]` y afirma que `side_effect_audit` con `--features e2e` falla en el baseline `93b4d96` por `PermissionDenied`. Los informes r1–r3 son salidas de revisiones anteriores. No ejecuté ninguna de estas afirmaciones. Siguiente acción: ninguna sobre el código; el Mantenedor decide si se mantienen.

## Límites y gates pendientes

- **Ejecutado y verificado:** `command npm test` (0, 1000 tests) y `command npm run lint` (0). Árbol limpio antes y después. Alcance del diff contra el baseline.
- **No ejecutado (no entregado en el paquete):** `cargo fmt`, `cargo clippy`, `cargo test` (crate y `src-tauri`), `npm run typecheck`, `npm run format:check`, `python3 .dcl/dcl.py doc-check`, regeneración de bindings y `git diff --exit-code src/bindings.ts`, y `side_effect_audit` con `--features e2e`.
- **Matriz no verificada:** casos 39, 41, 57 y 58, porque el texto de los criterios no llegó al paquete.
- **Gates `Vxx-VERIFY` propuestos** (el número lo asigna el Mantenedor):
  - `Vxx-VERIFY` (MV-13, casos 39, 41, 57 y 58): contrastar cada caso con su texto de matriz, ejecutando las pruebas de crate e IPC citadas en el diff.
  - `Vxx-VERIFY` (MV-13, Rust): `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings` y `cargo test --workspace` (o los subconjuntos que exija el plan).
  - `Vxx-VERIFY` (MV-13, bindings): tras regenerar, `git diff --exit-code src/bindings.ts` sin cambios.
  - `Vxx-VERIFY` (MV-13, e2e): `cargo test -p gitcanvas-core --features e2e --test side_effect_audit` en un entorno con loopback, comparado con el baseline `93b4d96`.
  - `Vxx-VERIFY` (MV-13, contrato): decidir y documentar si `get_worktree_file_content` con `side: unstaged` y `version: saved` debe devolver `Conflict` (comportamiento nuevo) o leer el disco (comportamiento del baseline).
- **Modelo o agente efectivo:** no declarado en el paquete ni observable desde la herramienta.
