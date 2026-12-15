# MV-20-5c — evidencia de construcción

Fecha: 2026-12-02. Rol: Constructor. Rama: `tarea/MV-20-5c`. Base: `c0ae1e0`
(sin commit; el runner crea el commit).

Este informe registra las comprobaciones del Constructor sobre MV-20-5c. No es el
informe de QA (`MV-20-5c-qa.md`, reservado al QA) ni un veredicto de aceptación.

## Cambios

- `e2e/markdown-omissions.spec.ts`: el recorrido `markdown_omissions_regresion_completa`
  deja de aceptar falsos positivos. Cambios:
  - Cada apertura de archivo (local o de stash) espera a que `.file-diff__path` muestre
    el nombre pedido.
  - El aviso tipado se busca entre todos los avisos del archivo abierto, no solo en el
    primero, y se espera hasta que aparezca el tipo pedido.
  - Intent-to-add en Anterior espera el aviso `IntentToAdd` («marcado para añadir»).
    El regex anterior, `/anterior|previous|versión/`, casaba con el texto del propio
    botón «Versión anterior».
  - Tras expandir `large.md`: Código pulsado y Render deshabilitado.
  - Tras expandir `stash-large.md`: Render ausente o deshabilitado, según MV20R-D05.
  - `vivo no guardado` no aparece en ninguna vista de stash.
- No cambian `wdio.conf.ts`, las pruebas Rust, `CONTEXT.md` ni `CHANGELOG.md`.

## Matriz de aceptación

| Criterio | Evidencia | Resultado |
|---|---|---|
| (1) MV19-T1 a T4 íntegros; brechas cubiertas por pruebas o citas | `mv19_t1_secuencias_del_plan_y_utf8_valido_exacto` (`blob.rs`); `mv19_t2_cada_origen_local_invalido_solo_omite_ese_lado` y `mv19_t3_indice_reabierto_conserva_etapas_sin_etapa_cero` (`worktree.rs`); `mv19_t2_stash_all_invalido_por_lado` (`stash_inspection.rs`); `invoke_repite_t2_t3_serializado` (`src-tauri/src/repository_tests.rs`, prueba nueva). Esta última repite conflicto en `staged`/`unstaged` × ambas versiones y stash en `all`/`staged`/`unstaged` × ambos lados, sobre JSON serializado. | PASS en `cargo test --workspace`. |
| (2) MV19-T5 nativo sin mocks, locales, conflicto, stash anterior/guardado, cambios de lado y de archivo | `markdown_omissions_regresion_completa` (prueba nueva) y `markdown_omissions_aviso_tipado` conservada, en `e2e/markdown-omissions.spec.ts`. Ningún `mock` en el spec. | PASS: `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts`, 2 passing. |
| (3) MV19-T6: intent-to-add, NUL, TooLarge y 32 MiB reales, con aviso y expansión | Regresión `expand_sobre_32_mib_devuelve_resource_limit` (`repository_tests.rs`), PASS. Intent-to-add y NUL: `worktree_content_ipc_returns_previous_intent_to_add_and_binary_statuses` y el recorrido nativo (`nul.md`, `intent.md`, `large.md`, `stash-large.md`). | PASS en `cargo test --workspace` y en WDIO. |
| (4) MV20-T1 a T6 íntegros y render seguro sobre el mismo SHA | Regresión `worktree_changed_oculta_contenido_hasta_relectura` (`src/components/FileDiffView/FileDiffView.test.tsx`), PASS aislada: 1 passed, 34 skipped. Suite completa de Vitest: 109 archivos, 1.037 tests. MV20-T1 a T5 en `StashView.test.tsx` y en el recorrido nativo. | PASS en `npm test`. Ver nota sobre el SHA. |
| (5) `CONTEXT.md` y `CHANGELOG.md` describen solo lo comprobado; prueba `preview_docs_solo_describe_lo_comprobado` | Se revisó cada afirmación de `CONTEXT.md` (sección «Markdown file previews») contra las pruebas: stash sin worktree vivo (`StashView.test.tsx`, `stash_inspection.rs`), aviso tipado y límites 2/32 MiB (`blob.rs`, `worktree.rs`, `expand_sobre_32_mib…`), HTML crudo e imágenes remotas inactivas (`Markdown.test.tsx`). `CHANGELOG.md` ya describe lo mismo, así que no se editó. La prueba `preview_docs_solo_describe_lo_comprobado` solo busca cadenas; la verificación real es la lectura anterior. | PASS en `cargo test --workspace`. |

## Comandos ejecutados

`npm` del shell es un alias de pnpm y el proyecto exige npm; se usó el binario
`npm-cli.js` 10.9.8 de la instalación de Node (`node …/npm-cli.js`).

- `npm test` (Vitest): 109 archivos y 1.037 tests aprobados. Salida 0.
- `npm run lint` (`eslint . --max-warnings=0`): salida 0.
- `cargo test --workspace`: salida 0. Todos los bloques `test result: ok`; incluye
  `invoke_repite_t2_t3_serializado`, `expand_sobre_32_mib_devuelve_resource_limit`,
  `preview_docs_solo_describe_lo_comprobado` y las cuatro pruebas `mv19_t*` citadas.
- `GITCANVAS_E2E_FIXTURE_KIND=mv19 npx wdio run ./wdio.conf.ts --spec e2e/markdown-omissions.spec.ts`:
  salida 0, `2 passing (2.6s)` en WebKit 605.1.15, macOS.
- Previos a la ejecución nativa: `npm run build` (salida 0) y
  `cargo build --release --features e2e,tauri/custom-protocol` (salida 0).
- Comprobaciones de la edición del spec: `typecheck:e2e`, `eslint` y `prettier --check`
  del archivo, todos sin errores.
- `python3 .dcl/dcl.py doc-check`: ver la ejecución final más abajo.

## Hallazgos durante la ejecución

*Hallazgo durante la ejecución:* el recorrido `markdown_omissions_regresion_completa`
heredado de MV-20-5b pasaba con comprobaciones que no probaban lo que decían. El
regex `/anterior|previous|versión/` casaba con el propio botón «Versión anterior», y
la apertura de archivo no confirmaba el archivo abierto. Al reforzarlo, el
intent-to-add en Anterior falló con el aviso real `IntentToAdd`. Esto se corrigió en
el spec, no en el producto.

*Hallazgo durante la ejecución:* el nombre de prueba del plan
`mv19_t4_completa_origenes_conflicto_y_modos_de_stash` no existe en el repositorio.
Su cobertura se cita de las pruebas existentes indicadas arriba, como permite el
criterio (1).

*Hallazgo durante la ejecución:* un stash `TooLarge` no ofrece control Render/Código
(MV20R-D05). El plan escribe «Código con Render deshabilitado» para `stash-large.md`.
El recorrido acepta Render ausente o deshabilitado en ese caso. Para `large.md` local
sí exige Código pulsado y Render deshabilitado.

*Hallazgo durante la ejecución:* `MV-20-5b-qa.md` aparece en `Archivos:`, pero no
existe y es un informe de QA. No se creó: no hay QA de MV-20-5b, y crearlo sería
evidencia inventada. `MV-20-5c-qa.md` queda reservado al QA.

*Hallazgo durante la ejecución:* `CHANGELOG.md` figura en el alcance, pero el paquete
también pide no editarlo como archivo compartido. Como su contenido ya describe lo
comprobado, no se tocó y no hay conflicto que resolver.

*Hallazgo durante la ejecución:* el WDIO imprime `WARN tauri-service: Failed to clear
mock store: A sessionId is required` al cerrar la sesión. Es ruido de limpieza del
servicio; no afecta al resultado de las pruebas.

## Nota sobre el SHA

Los comandos se ejecutaron sobre `c0ae1e0` más el cambio sin commit de
`e2e/markdown-omissions.spec.ts`. La regla (4) pide evidencia sobre el SHA de la
integración; ese SHA lo fija el runner al crear el commit. QA debe repetir los
comandos sobre ese SHA.

## Sin verificar

- No se hizo una prueba de sensibilidad de las comprobaciones nuevas del spec, es
  decir, no se confirmó que fallen al inyectar un defecto.
- La ejecución nativa se hizo solo en macOS (WebKit).
