## Veredicto: PASS

**Tarea:** EL-24
**Revisión:** 1
**Baseline revisado:** `9d854bd6d528ab7ff5d60a3acc0e4ffd6f077bba..45ab2299f50d3d82fc197e6ffd2c54b2f1f5e037`
**Alcance:** `src-tauri/src/command_invariant_tests.rs`, `src-tauri/src/commands/accounts.rs`, `src-tauri/src/commands/github.rs`, `src-tauri/src/commands/repo_setup.rs`, `src-tauri/src/commands/runtime.rs`, `src-tauri/src/repository_tests.rs`

### Contexto recibido

- Plan y aceptación: EL-24 (carril S, plan `docs/plan/2026-12-16-v0.11-implementacion.md`), criterios C1 y C2 para aislar las lecturas de credenciales en `runtime::credential_read` (cupo propio de 2, mismos reintentos y espera que `read`) y migrar `has_github_token`, `has_gitlab_token`, `list_github_repositories` y `github_repository_owners` fuera de `runtime::read`.
- Diff y baseline: diff sobre los 6 archivos del alcance desde `9d854bd6d528ab7ff5d60a3acc0e4ffd6f077bba` hasta `45ab2299f50d3d82fc197e6ffd2c54b2f1f5e037`.
- Contexto adicional del entorno QA: lectura de los 6 archivos modificados del workspace para verificar líneas y contexto exacto; sin ejecución de comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Con dos llamadas a `has_github_token` bloqueadas dentro del servicio de credenciales, una lectura con `runtime::read` se completa; la prueba suelta las consultas bloqueadas antes de terminar, también si falla. | `src-tauri/src/commands/runtime.rs:24,109-112,163-171` crea `credential_read_gate` con capacidad 2 (`MAX_CONCURRENT_CREDENTIAL_READS`) y `credential_read` con `READ_RETRIES`, `READ_BACKOFF` y `OPERATION_GATE_TIMEOUT`. En `src-tauri/src/repository_tests.rs:924-1010`, la prueba `repository_tests::a_blocked_credential_query_does_not_block_git_reads` usa el guardia RAII `Release` (`Drop` en líneas 935-941) para abrir el `Condvar` incluso en fallo, bloquea dos invocaciones de `has_github_token` dentro de `Blocking::has` (líneas 979-989), ejecuta `runtime::read` y verifica su finalización con `assert_eq!(value.unwrap(), 7)` (línea 1004), y luego suelta y espera ambas consultas con `assert_eq!(query.join().unwrap().unwrap(), json!(false))` (líneas 1006-1009). Salida del runner: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --lib -- --exact repository_tests::a_blocked_credential_query_does_not_block_git_reads` → código 0 (`1 passed; 0 failed`). | PASS | no |
| C2 | Ninguno de los cuatro comandos que leen el token guardado usa `read`: todos usan `credential_read`, comprobado sobre el código fuente de cada función. | Los cuatro comandos invocan `credential_read`: `has_gitlab_token` (`src-tauri/src/commands/accounts.rs:23-25`), `has_github_token` (`src-tauri/src/commands/github.rs:103-108`), `list_github_repositories` (`src-tauri/src/commands/github.rs:123-128`) y `github_repository_owners` (`src-tauri/src/commands/repo_setup.rs:180-185`); escrituras y transferencias no cambian. En `src-tauri/src/command_invariant_tests.rs:351-374`, `command_invariant_tests::commands_reading_the_stored_token_use_the_credential_gate` inspecciona el AST de las cuatro funciones y comprueba `assert!(calls.called.contains("credential_read"), ...)` (líneas 365-368) y `assert!(!calls.called.contains("read"), ...)` (líneas 369-372). Salida del runner: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --lib -- --exact command_invariant_tests::commands_reading_the_stored_token_use_the_credential_gate` → código 0 (`1 passed; 0 failed`). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner en el HEAD de la entrega: `Test Files 120 passed (120)`, `Tests 1173 passed (1173)`. |
| `npm run lint` | 0 | Ejecutado por el runner en el HEAD de la entrega: `eslint . --max-warnings=0` sin errores ni advertencias. |
| `npm run typecheck` | 0 | Ejecutado por el runner en el HEAD de la entrega: `tsc --noEmit` sin errores. |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --lib -- --exact repository_tests::a_blocked_credential_query_does_not_block_git_reads` | 0 | Ejecutado por el runner en el HEAD de la entrega: `1 passed; 0 failed; 0 ignored; 97 filtered out`. |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas --lib -- --exact command_invariant_tests::commands_reading_the_stored_token_use_the_credential_gate` | 0 | Ejecutado por el runner en el HEAD de la entrega: `1 passed; 0 failed; 0 ignored; 97 filtered out`. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo ejecutado por el runner antes de esta sesión según `cobertura` (`codigo_salida: 0`; salida completa no adjunta en `salidas`). |

### Hallazgos

- Ninguno.

## Límites y gates pendientes

- QA no ejecutó comandos locales por protocolo de QA de tarea; los resultados de las suites provienen exclusivamente de las salidas y metadatos adjuntos por el runner.
- El comando de perfil completo (`npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`) figura con `codigo_salida: 0` en `cobertura`, sin transcripción de stdout de `cargo test --workspace` en `salidas`.
- No se proponen gates `Vxx-VERIFY`: ambos criterios de aceptación están cubiertos por las pruebas automatizadas ejecutadas por el runner.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src-tauri/src/commands/runtime.rs:24,109-112,163-171 y src-tauri/src/repository_tests.rs:924-1010 (a_blocked_credential_query_does_not_block_git_reads con Release::drop en líneas 935-941 y assert_eq!(value.unwrap(), 7) en línea 1004); salida del runner con código 0 (1 passed; 0 failed)", "accion": ""}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src-tauri/src/commands/accounts.rs:24, src-tauri/src/commands/github.rs:107,124, src-tauri/src/commands/repo_setup.rs:181 y src-tauri/src/command_invariant_tests.rs:351-374 (commands_reading_the_stored_token_use_the_credential_gate con aserciones en líneas 365-372); salida del runner con código 0 (1 passed; 0 failed)", "accion": ""}], "hallazgos": []}
```
