## Veredicto: PASS

**Tarea:** EL-31
**Revisión:** r4
**Baseline revisado:** `b935027f0aa73eab29d65df4eb85280e3b255ce3..ec010e963d57e409cea2b7168b7ad2419a8d430b`
**Alcance:** `CHANGELOG.md`, `Cargo.lock`, `Cargo.toml`, `crates/gitcanvas-core/src/`, `crates/gitcanvas-core/tests/`, `src-tauri/src/`

### Contexto recibido

- Plan y aceptación: EL-31 (Carril S, plan `docs/plan/2026-12-16-v0.11-implementacion.md`): actualizar `zbus` en el lock a 5.19.1 (RUSTSEC-2026-0724) y `git2` a 0.22 con las mismas features (RUSTSEC-2026-0706), ajustar el código solo donde la API lo exija, anotar en `CHANGELOG.md` bajo `[0.11.0]` sección `Security` y no añadir excepciones en `deny.toml`.
- Diff y baseline: commit inicial `b935027f0aa73eab29d65df4eb85280e3b255ce3`, commit revisado `ec010e963d57e409cea2b7168b7ad2419a8d430b`; todos los archivos del diff pertenecen al alcance declarado (`src-tauri/src/` no requirió cambios).
- Contexto adicional del entorno QA: lectura directa (solo lectura, sin ejecutar comandos) de `deny.toml`, `Cargo.toml`, `CHANGELOG.md` y los archivos Rust modificados en `crates/gitcanvas-core/src/` y `crates/gitcanvas-core/tests/` para contrastar las adaptaciones de API de `git2` 0.22 y las aserciones.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | `cargo deny` no informa vulnerabilidades ni avisos de unsound; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo deny check`. | `Cargo.toml:72` actualiza `git2` a `"0.22"` manteniendo `default-features = false` y las mismas features (`vendored-libgit2`, `vendored-openssl`, `ssh`, `https`); `Cargo.lock:1478-1480` fija `git2` en `0.22.0`, `Cargo.lock:2378-2380` actualiza `libgit2-sys` a `0.19.0+2.0.0`, y `Cargo.lock:6110-6112` / `Cargo.lock:6145-6147` fijan `zbus` y `zbus_macros` en `5.19.1`. `deny.toml:10-15` permanece sin cambios y con `ignore = []`, `unmaintained = "workspace"` y `unsound = "workspace"`. `CHANGELOG.md:30-32` registra ambas actualizaciones bajo `## [0.11.0]` en `### Security`. Salida adjunta del runner para `PATH="$HOME/.cargo/bin:$PATH" cargo deny check`: código `0`, `PASS`, reflejando `git2 v0.22.0`, `zbus v5.19.1` y `zbus_macros v5.19.1` en el grafo. | PASS | no |
| C2 | el núcleo sigue pasando sus pruebas; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core`. | Adaptaciones mínimas a los cambios de firma de `git2` 0.22 revisadas sin defectos: `crates/gitcanvas-core/src/actions.rs:231` (`upstream.name().unwrap_or("upstream")`), `crates/gitcanvas-core/src/refs.rs:77` (`branch.name()?.into()`), `crates/gitcanvas-core/src/releases/source.rs:55` (`.filter_map(std::result::Result::ok)`) y `164-166` (`options.initial_head("main").unwrap()`), `crates/gitcanvas-core/src/repo_setup.rs:414-416` (`options.initial_head(&branch).map_err(...)`), `crates/gitcanvas-core/src/stash_write.rs:431` (`checkout.path(path)?`), `crates/gitcanvas-core/src/worktree.rs:724` (`.pathspec(path)?`) y `crates/gitcanvas-core/src/worktrees.rs:161` (`let name = entry?;`). Pruebas y aserciones actualizadas en `crates/gitcanvas-core/tests/branches.rs:63` (`branch_names`) y `219` (`rename_keeps_the_upstream`: `assert_eq!(upstream.name().unwrap(), "origin/side")`), y `crates/gitcanvas-core/tests/first_push.rs:78` (`first_push_sets_upstream`: `assert_eq!(branch.upstream().unwrap().name().unwrap(), "origin/work")`). Salida adjunta del runner para `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core`: código `0`, `PASS` (ejecución de las suites de integración y `Doc-tests gitcanvas_core`); perfil completo `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace`: código `0`. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner en HEAD: PASS (`vitest run`: `Test Files 122 passed (122)`, `Tests 1191 passed (1191)`). |
| `npm run lint` | 0 | Ejecutado por el runner en HEAD: PASS (`eslint . --max-warnings=0`). |
| `npm run typecheck` | 0 | Ejecutado por el runner en HEAD: PASS (`tsc --noEmit`). |
| `PATH="$HOME/.cargo/bin:$PATH" cargo deny check` | 0 | Ejecutado por el runner en HEAD: PASS (extracto adjunto muestra el grafo con `git2 v0.22.0`, `zbus v5.19.1` y `zbus_macros v5.19.1`). |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core` | 0 | Ejecutado por el runner en HEAD: PASS (extracto adjunto muestra la ejecución de las suites de integración de `gitcanvas-core` y `Doc-tests gitcanvas_core`). |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo ejecutado por el runner antes de esta sesión (`codigo_salida: 0` en `cobertura`). |

### Hallazgos

- Ninguno.

## Límites y gates pendientes

- QA no ejecutó ningún comando en esta sesión; todos los resultados de la tabla Suites provienen de las ejecuciones adjuntas por el runner en el HEAD de la entrega.
- Los extractos adjuntos por el runner para `cargo deny check` y `cargo test -p gitcanvas-core` no incluyen las líneas finales de resumen (totales de pruebas Rust o el resumen `advisories ok`), aunque el runner reporta código de salida `0` y `resultado_mecanico: PASS` para ambos comandos y para el perfil completo.
- Gates pendientes propuestos: ninguno.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "Cargo.toml:72, Cargo.lock:1478-1480, Cargo.lock:6110-6112, deny.toml:10-15, CHANGELOG.md:30-32 y salida del runner de `PATH=\"$HOME/.cargo/bin:$PATH\" cargo deny check` (código 0, PASS) sin excepciones en deny.toml.", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/{actions.rs:231,refs.rs:77,releases/source.rs:55,repo_setup.rs:414-416,stash_write.rs:431,worktree.rs:724,worktrees.rs:161}, crates/gitcanvas-core/tests/branches.rs:219 (`rename_keeps_the_upstream`), crates/gitcanvas-core/tests/first_push.rs:78 (`first_push_sets_upstream`) y salidas del runner de `PATH=\"$HOME/.cargo/bin:$PATH\" cargo test -p gitcanvas-core` y `npm test && PATH=\"$HOME/.cargo/bin:$PATH\" cargo test --workspace` (código 0, PASS).", "accion": "ninguna"}], "hallazgos": []}
```
