## Veredicto: PASS

**Tarea:** MV-20-2
**Revisión:** 2 (salida `docs/verification/v0.10/MV-20-2-qa-r2.md`)
**Baseline revisado:** `6091db1..28a5425`
**Alcance:** Criterios C1–C3 de la matriz del runner, pruebas nuevas `invoke_repite_t2_t3_serializado`, `markdown_omissions_aviso_tipado` y `expand_sobre_32_mib_devuelve_resource_limit`, y la regresión de la suite Rust y del E2E `mv19`.

### Contexto recibido

- Plan y aceptación: `docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md`, entrega MV-20-2 (MV19-T4/T5/T6, matriz C1–C3 del runner).
- Diff y baseline: `6091db1..28a5425`. HEAD del checkout = `28a5425f791ce02d525ee7067bcdd38c62b2ea2e`, coincide con `commit_revisado`. Árbol limpio.
- Contexto adicional del entorno QA:
  - En esta shell, `npm` es un alias a pnpm, y el proyecto lo rechaza con `This project is configured to use npm`. Esa primera ejecución de `npm run lint` fue un fallo del entorno, no del código. Se repitió con el binario npm real (`/Users/davidcardenas/.nvm/versions/node/v22.22.3/bin/npm`, v10.9.8) y dio exit 0.
  - El binario E2E `target/release/gitcanvas` tenía mtime anterior al commit. Se ejecutó `cargo build --release --features e2e,tauri/custom-protocol`, que terminó en exit 0 en 0.43 s sin recompilar (Cargo lo consideró al día). El WDIO se repitió sobre ese binario.
  - La salida adjunta del perfil completo del runner está truncada (solo cola de `cargo test`). Se registra con su código de salida, tal como indican las instrucciones, pero no pude verificar su contenido completo.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | MV19-T4 / C4: invoke real tras `open_repository` repite T2 y T3 sobre JSON serializado. Prueba nueva: `invoke_repite_t2_t3_serializado`; Pruebas: `cargo test --workspace` | `cargo test --workspace` (exit 0): `test repository_tests::invoke_repite_t2_t3_serializado ... ok`. La prueba abre el repo con `open_repository`, invoca `get_worktree_snapshot` y `get_worktree_file_content` (staged/unstaged, previous/saved) y `get_stash_file_content`, y valida `status`, `omitted`, `text` nulo, ausencia de `\u{fffd}` y el texto legible de `disk.md`. Log: `/private/tmp/claude-501/-Users-davidcardenas-Developer-Tauri-GitCanvas-worktrees-MV-20-2/ab7203b5-98ac-46ae-b53b-62dd543cc92b/scratchpad/cargo-ws.log` | PASS | no |
| C2 | MV19-T5 / C5: WDIO nativo con fixture `mv19`: aviso tipado sin región ni contenido del lado omitido. Prueba nueva: `markdown_omissions_aviso_tipado`; Pruebas: `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts` | Dos ejecuciones con exit 0 (`1 passing`): `[webkit 605.1.15 macos #0-0] ✓ markdown_omissions_aviso_tipado`. La prueba exige `.diff-viewer__notice` con `/binari|binary/`, que `.file-diff` no contenga "nul omitted", y que no existan `.markdown-preview`, `.diff-line` ni `[aria-label^='Vista previa de']`. Logs: `…/scratchpad/wdio-mv19.log` y `…/scratchpad/wdio-mv19-2.log` | PASS | no |
| C3 | MV19-T6 / C6 (IPC): intent-to-add, NUL y TooLarge reales; sobre 32 MiB `expand` devuelve ResourceLimitExceeded. Prueba nueva: `expand_sobre_32_mib_devuelve_resource_limit`; Pruebas: `cargo test --workspace` | `cargo test --workspace` (exit 0): `test repository_tests::expand_sobre_32_mib_devuelve_resource_limit ... ok` (archivo de 32 MiB + 1 byte, `expand: true`, `error["kind"] == "ResourceLimitExceeded"`). Intent-to-add: `worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses ... ok` (prueba previa, no nueva). NUL: la misma prueba previa usa `binary.bin` con `\0` (estado `binary`). TooLarge: `worktree_content_ipc_returns_previous_conflict_and_too_large_statuses` (prueba previa, `ok` en la suite) | PASS | no |

### Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && cargo test --workspace` (perfil completo del runner, adjunto; **no re-ejecutado por QA**) | 0 | Registrado según `salidas`. La cola adjunta muestra `Doc-tests gitcanvas_lib` / `gitcanvas_core` sin fallos. No pude verificar el resumen completo de Vitest. |
| `npm run lint` (con npm v22.22.3; el alias pnpm del shell falló antes con un error de gestor de paquetes) | 0 | `eslint . --max-warnings=0` sin salida de errores. |
| `cargo test --workspace` | 0 | Todos los bloques `test result: ok` (sin `FAILED` ni `panicked`). Incluye las dos pruebas nuevas, ambas `ok`. Log: `…/scratchpad/cargo-ws.log` |
| `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts` (2 ejecuciones) | 0 / 0 | `1 passing` en ambas. Aparece un `WARN tauri-service: Failed to clear mock store … sessionId is required` durante `afterSession`, sin efecto en el resultado. |
| `cargo build --release --features e2e,tauri/custom-protocol` | 0 | `Finished release profile` en 0.43 s (sin recompilación). |

### Hallazgos

- Ninguno bloqueante. Los tres criterios están cubiertos por evidencia directa y pasan.
- Observación no bloqueante: la prueba nueva de IPC no contiene un caso NUL propio. La cobertura de NUL sobre IPC viene de la prueba previa `worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses` (`binary.bin` con `\0`) y del E2E con `nul.md`. La aceptación no lo exige como prueba nueva.
- Observación no bloqueante: el `WARN` de `Failed to clear mock store` en WDIO es ruido del servicio y no afecta el resultado.

## Límites y gates pendientes

- Límite: el perfil completo `npm test && cargo test --workspace` no se re-ejecutó en esta revisión. Se registró con el código adjunto por el runner, según las instrucciones. Su salida adjunta está truncada, así que no pude verificar el resumen de Vitest.
- Límite: el primer `npm run lint` falló por el alias de npm a pnpm del shell. Se resolvió con el binario npm real y el resultado de la segunda ejecución (exit 0) es el que se registra.
- Límite: el E2E se ejecutó sobre el binario release reconstruido desde el árbol actual (Cargo lo reportó al día). Esto no sustituye una build limpia de CI.
- Gates `Vxx-VERIFY` propuestos: ninguno. No hay puntos de la aceptación sin verificar.

C1: PASS
C2: PASS
C3: PASS
