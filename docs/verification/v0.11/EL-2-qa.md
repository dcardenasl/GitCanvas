## Veredicto: PASS

**Tarea:** EL-2  
**Revisión:** 1  
**Baseline revisado:** `e4cce7027f9dc8d7d8c1efc169a32d07f04538f5..613c6e5f391971762d4911eb89d53b127591e52b`  
**Alcance:** Guardado de stash: cambios rastreados, archivos no rastreados e ignorados, mensaje predeterminado, ausencia de cambios y HEAD sin commits.

### Contexto recibido

- Plan y aceptación: EL-2, plan de v0.11; seis criterios C1..C6.
- Diff y baseline: diff recibido frente al commit inicial `e4cce7027f9dc8d7d8c1efc169a32d07f04538f5`; SHA revisado `613c6e5f391971762d4911eb89d53b127591e52b`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Guardar con cambios rastreados y mensaje crea el stash y deja el árbol limpio. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_tracked_changes_with_message`: `assert_eq!(messages.len(), 1)`, `assert_eq!(ids, vec![id])`, `assert!(dirty_paths(&fixture).is_empty())` y lectura de `a.txt` igual a `"a\n"`. El runner reporta PASS para la prueba exacta. | PASS | no |
| C2 | Guardar sin cambios devuelve `NothingToStash` y no escribe. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_without_changes_is_refused`: `assert!(matches!(outcome, SaveStashOutcome::NothingToStash))` y `assert!(stash_messages(&fixture).is_empty())`. El runner reporta PASS para la prueba exacta. | PASS | no |
| C3 | Al excluir los no rastreados, esos archivos siguen en disco. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_leaves_untracked_files_when_excluded`: `assert_eq!(fs::read_to_string(...), "new\n")` y `assert_eq!(dirty_paths(&fixture), vec!["new.txt".to_owned()])`. El runner reporta PASS para la prueba exacta. | PASS | no |
| C4 | Al incluirlos, los no rastreados se guardan y salen del disco, y los ignorados quedan. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_includes_untracked_but_not_ignored_files`: `assert!(!...join("new.txt").exists())`, `assert!(...join("debug.log").exists())` y `assert_eq!(stash_messages(&fixture).len(), 1)`. El runner reporta PASS para la prueba exacta. | PASS | no |
| C5 | Un mensaje vacío usa el nombre de la rama. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_defaults_the_message_to_the_branch`: `assert_eq!(message, "main")` y `assert!(stash_messages(&fixture)[0].contains("main"))`. El runner reporta PASS para la prueba exacta. | PASS | no |
| C6 | Un repositorio sin commits se rechaza sin escribir. | `crates/gitcanvas-core/tests/stash_write.rs`, `save_on_unborn_head_is_refused`: `assert!(matches!(error, AppError::InvalidInput(_)))`, `assert!(stash_messages(&fixture).is_empty())` y `assert!(...join("new.txt").exists())`. El runner reporta PASS para la prueba exacta. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test && npm run lint && cargo test -p gitcanvas-core --test stash_write -- --exact save_tracked_changes_with_message && cargo test -p gitcanvas-core --test stash_write -- --exact save_without_changes_is_refused && cargo test -p gitcanvas-core --test stash_write -- --exact save_leaves_untracked_files_when_excluded && cargo test -p gitcanvas-core --test stash_write -- --exact save_includes_untracked_but_not_ignored_files && cargo test -p gitcanvas-core --test stash_write -- --exact save_defaults_the_message_to_the_branch && cargo test -p gitcanvas-core --test stash_write -- --exact save_on_unborn_head_is_refused` | 0 | Perfil completo adjunto: `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`; código 0. |
| `npm test` | 0 | PASS; 113 archivos y 1097 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_tracked_changes_with_message` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_without_changes_is_refused` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_leaves_untracked_files_when_excluded` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_includes_untracked_but_not_ignored_files` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_defaults_the_message_to_the_branch` | 0 | PASS; 1 prueba pasó. |
| `cargo test -p gitcanvas-core --test stash_write -- --exact save_on_unborn_head_is_refused` | 0 | PASS; 1 prueba pasó. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo adjunto; el paquete reporta código 0. |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; registré las salidas adjuntas por el runner. No quedan puntos de aceptación sin verificar ni gates `Vxx-VERIFY` pendientes.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_tracked_changes_with_message: verifica stash e id, árbol limpio y restauración de a.txt; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_without_changes_is_refused: comprueba NothingToStash y stash vacío; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_leaves_untracked_files_when_excluded: comprueba contenido de new.txt y que siga como ruta sucia; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_includes_untracked_but_not_ignored_files: comprueba que new.txt desaparezca, debug.log permanezca y haya stash; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_defaults_the_message_to_the_branch: comprueba mensaje main en el resultado y en el stash; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"crates/gitcanvas-core/tests/stash_write.rs, save_on_unborn_head_is_refused: comprueba InvalidInput, ausencia de stash y permanencia del archivo; salida adjunta de la prueba exacta: PASS, código 0.","accion":"ninguna"}],"hallazgos":[],"comandos_no_ejecutados":["npm test","npm run lint","cargo test -p gitcanvas-core --test stash_write -- --exact save_tracked_changes_with_message","cargo test -p gitcanvas-core --test stash_write -- --exact save_without_changes_is_refused","cargo test -p gitcanvas-core --test stash_write -- --exact save_leaves_untracked_files_when_excluded","cargo test -p gitcanvas-core --test stash_write -- --exact save_includes_untracked_but_not_ignored_files","cargo test -p gitcanvas-core --test stash_write -- --exact save_defaults_the_message_to_the_branch","cargo test -p gitcanvas-core --test stash_write -- --exact save_on_unborn_head_is_refused","npm test && PATH=\"$HOME/.cargo/bin:$PATH\" cargo test --workspace"],"limites":["Las salidas fueron adjuntadas por el runner; no se ejecutaron comandos durante esta revisión."],"gates_pendientes":[]}
```
