## Veredicto: PASS

**Tarea:** RP-2
**Revisión:** r4
**Baseline revisado:** `04b59ed175ff87b6a938fe2e3c181c541e24d630..578a2245ac9e00b491f9be9d8c8b4cea81a49aa4`
**Alcance:** `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/tests/actions.rs`, `crates/gitcanvas-core/tests/first_push.rs`, `src-tauri/src/command_invariant_tests.rs`

### Contexto recibido

- Plan y aceptación: Tarea `RP-2` (`docs/plan/2026-12-20-v0.10.2-implementacion.md#rp-2-validación-del-envío-en-el-núcleo`), criterios `C1`, `C2` y `C3`.
- Diff y baseline: Commit `578a2245ac9e00b491f9be9d8c8b4cea81a49aa4` sobre baseline inicial `04b59ed175ff87b6a938fe2e3c181c541e24d630`.
- Contexto adicional del entorno QA: Lectura directa de solo lectura de los cuatro archivos del alcance y de `crates/gitcanvas-core/src/repo_setup.rs` para verificar `PushPlan` y `get_remote_setup`; ningún comando ejecutado por QA.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | El plan se rechaza sin escritura si cambian raíz, HEAD, rama, upstream, remoto, ref o push URL. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. | Código: `crates/gitcanvas-core/src/actions.rs:484-497` (`push_confirmed_with` valida `RemoteOffer::Ready { plan: current } if current == *plan` contra `PushPlan` en `crates/gitcanvas-core/src/repo_setup.rs:99-115` —que incluye `root`, `mode`, `branch`, `tip`, `remote`, `target_ref`, `push_url`— y retorna `Err(stale_plan())` con `AppError::Conflict` antes de `push_refspec` o escritura de configuración). Prueba: `crates/gitcanvas-core/tests/first_push.rs:182-250` (`a_plan_is_rejected_without_writing_when_one_variable_changes`) mediante `assert_stale_and_untouched` en `crates/gitcanvas-core/tests/first_push.rs:140-146` (`assert!(matches!(error, AppError::Conflict(_)))`, `assert_eq!(config_file(local), before)`, `assert!(remote.references().unwrap().next().is_none())`). Runner: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup` (código 0, `test a_plan_is_rejected_without_writing_when_one_variable_changes ... ok`, `resultado_mecanico: PASS`). | PASS | no |
| C2 | Un primer push publica solo la rama planeada y configura el seguimiento después de que el remoto la acepte; rechazo o error deja el seguimiento intacto. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. | Código: `crates/gitcanvas-core/src/actions.rs:498-522` construye un único refspec `refs/heads/{branch}:{target_ref}`, propaga errores de `push_refspec(...)?` antes de grabar seguimiento, devuelve `RejectedNonFastForward` sin grabar seguimiento y solo llama a `record(&repo, plan)` (`record_tracking` en `crates/gitcanvas-core/src/actions.rs:531-535`) cuando `outcome` es `PushOutcome::Pushed` y `plan.mode == PushMode::First`. Pruebas: `crates/gitcanvas-core/tests/first_push.rs:149-179` (`confirmed_first_push_publishes_only_the_planned_branch_then_tracks_it`, aserciones en líneas 163-178 verifican `ConfirmedPushOutcome::Pushed`, `refs/heads/work == tip`, ausencia de `refs/heads/other` y `refs/tags/v1`, y claves `branch.work.remote`/`branch.work.merge`), `crates/gitcanvas-core/tests/first_push.rs:253-274` (`a_rejected_confirmed_push_leaves_tracking_intact`, líneas 266-273 verifican `RejectedNonFastForward`, `config_file` intacto y SHA remoto intacto), `crates/gitcanvas-core/tests/actions.rs:402-439` (`a_confirmed_tracked_push_goes_to_the_tracked_name_and_keeps_tracking`, línea 435) y `crates/gitcanvas-core/tests/actions.rs:442-468` (`a_confirmed_push_behind_the_remote_is_rejected_and_changes_nothing`, línea 464). Runner: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup` (código 0, `7 passed; 0 failed` en `first_push`, `resultado_mecanico: PASS`). | PASS | no |
| C3 | Un fallo local tras aceptación remota distingue el push realizado y no provoca reintento. Pruebas: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup`. | Código: `crates/gitcanvas-core/src/actions.rs:446-453` define `ConfirmedPushOutcome::PushedTrackingNotSaved { branch, remote, reason }` y `crates/gitcanvas-core/src/actions.rs:512-521` captura `Some(Err(error))` de `record(&repo, plan)` tras `PushOutcome::Pushed`, devolviendo `Ok(ConfirmedPushOutcome::PushedTrackingNotSaved { .. })` sin reintentar el push ni `record`. Prueba: `crates/gitcanvas-core/tests/first_push.rs:277-299` (`a_local_failure_after_remote_acceptance_reports_the_push_as_done`), con aserciones en líneas 288 (`assert_eq!(attempts, 1)`), 289-296 (`ConfirmedPushOutcome::PushedTrackingNotSaved`), 297 (`remote.refname_to_id("refs/heads/work").unwrap() == tip`) y 298 (`assert_eq!(config_file(&local), before)`). Runner: `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup` (código 0, `7 passed; 0 failed` en `first_push`, `resultado_mecanico: PASS`). | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner en el HEAD de la entrega: Vitest `113 passed (113)` archivos, `1093 passed (1093)` pruebas. |
| `npm run lint` | 0 | Ejecutado por el runner en el HEAD de la entrega: `eslint . --max-warnings=0` sin errores ni advertencias. |
| `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup` | 0 | Ejecutado por el runner en el HEAD de la entrega: `tests/actions.rs`, `tests/first_push.rs` (`7 passed; 0 failed`) y `tests/repo_setup.rs` (`16 passed; 0 failed`) en verde (la salida adjunta trunca la parte inicial correspondiente al detalle línea por línea de `actions` y las primeras pruebas de `first_push`). |
| `npm test && cargo test --workspace` | 0 | Ejecutado por el runner como perfil completo según `cobertura` (`codigo_salida: 0`; cubre también `src-tauri/src/command_invariant_tests.rs`). |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

- En `crates/gitcanvas-core/tests/actions.rs:534-540`, `pull_fetches_tags_for_new_commits_but_not_unrelated_remote_tags` dejó de empujar `refs/tags/unrelated-tag` al repositorio bare y ahora afirma `bare.find_reference("refs/tags/unrelated-tag").is_err()`. Al no existir ese tag en el remoto, la comprobación posterior de que `pull_fast_forward` no descarga `unrelated-tag` (`crates/gitcanvas-core/tests/actions.rs:562-566`) queda vacua para el filtrado de tags remotos no relacionados. Conviene restaurar la publicación de `refs/tags/unrelated-tag` en el bare local (sin `git daemon`) para conservar la cobertura original de esa prueba de `pull`.
- En `crates/gitcanvas-core/src/actions.rs:492-497`, `repo.find_remote(&plan.remote)` se resuelve antes de `get_remote_setup(active)` (que vuelve a abrir el repositorio y leer la configuración). Aunque evita una segunda resolución tras la validación, ante una modificación concurrente entre ambas lecturas el handle `remote` podría corresponder a la configuración previa a `get_remote_setup`.

## Límites y gates pendientes

- QA no ejecutó comandos en esta sesión (modo de solo lectura según procedimiento); toda la evidencia de ejecución proviene de las salidas y la cobertura adjuntas por el runner.
- `cargo fmt --all --check` (mencionado en el bloque de comandos del plan de `RP-2`) no aparece en `salidas` ni en `cobertura`, por lo que no fue verificado en esta ronda. Gate propuesto: `V010-VERIFY` (ejecutar `cargo fmt --all --check` y el perfil completo con salida íntegra en `verify-version` antes del cierre de v0.10.2).
- La salida adjunta de `cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup` llegó truncada al inicio y no muestra individualmente los nombres de las pruebas de `actions.rs` ni de las primeras pruebas de `first_push.rs`, aunque el código de salida fue `0`, `first_push` reportó `7 passed; 0 failed` y el perfil completo `npm test && cargo test --workspace` salió con código `0`.

C1: PASS
C2: PASS
C3: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/actions.rs:484-497 y crates/gitcanvas-core/tests/first_push.rs:140-146,182-250 (a_plan_is_rejected_without_writing_when_one_variable_changes); runner cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup codigo 0", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/actions.rs:498-535, crates/gitcanvas-core/tests/first_push.rs:149-179,253-274 y crates/gitcanvas-core/tests/actions.rs:402-468; runner cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup codigo 0", "accion": "ninguna"}, {"id": "C3", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/actions.rs:446-453,512-521 y crates/gitcanvas-core/tests/first_push.rs:277-299 (a_local_failure_after_remote_acceptance_reports_the_push_as_done); runner cargo test -p gitcanvas-core --test first_push --test actions --test repo_setup codigo 0", "accion": "ninguna"}], "hallazgos": []}
```
