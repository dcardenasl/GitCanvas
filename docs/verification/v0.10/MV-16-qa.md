# MV-16 — verificación independiente

**Veredicto: PASS**

**Baseline revisado:** `3a89902af78c907a71b241f60cdacc51e7eb4e1e..77664bf84b976ac8d1ddffcff982237f256d3d15`, más el diff final de esta sesión.
**Alcance:** MV-D34, casos 33 y 51, cuentas y acceso, accesibilidad y recorridos.

## Resultado

| Criterio | Resultado | Evidencia |
|---|---|---|
| Caso 33: cuentas sin revelar secreto ni username y recuperación diferenciada | PASS | `AccountsControl.test.tsx`, `provider_tokens_are_isolated_and_deleted_independently` y `status_mapping_keeps_auth_not_found_and_rate_limit_typed`; el flujo revisado no consulta `/user`. |
| Caso 51: foco, teclado, etiquetas, idiomas, temas y viewport | PASS | Prueba de componente con Tab → Space → Shift+Tab → Space y estado `aria-pressed`; CSS `:focus-visible`; E2E de markdown con región, `dir=auto`, viewport 940×600 y cuatro capturas EN/ES × claro/oscuro. |
| Recorrido de releases GitLab | PASS | E2E de loopback de proyecto anidado, listado/detalle y sin credenciales. |

## Comandos y salidas recibidas

- `npm test -- src/components/FileDiffView/FileDiffView.test.tsx`: PASS, 35 pruebas.
- `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts`: PASS, 2 pruebas.
- E2E `e2e/gitlab-releases.spec.ts`: PASS reportado, 1 prueba.
- `npm test`: PASS, 1.055 pruebas en 110 archivos.
- `npm run typecheck`, `npm run typecheck:e2e`, `npm run lint`, `npm run format:check`: PASS.
- `cargo test --workspace`, Clippy estricto y `cargo fmt --all --check`: PASS.
- `npm run build` y app nativa release con `e2e,tauri/custom-protocol`: PASS.

QA revisó el diff y las evidencias recibidas; no ejecutó comandos.

## Límites

El perfil E2E completo no pasó en macOS: hay fallos reportados en foco del título de `authors-releases`, timeout de `graph-performance` con 10.000 commits, timeout de polling del diff preparado en `local-changes` con alerta de compatibilidad y timeout de `workspace`. Los recorridos E2E dirigidos de MV-16 pasaron; no se atribuyen esos fallos a MV-16. No quedan gates pendientes para esta tarea.
