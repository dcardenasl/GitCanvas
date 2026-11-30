# TASKS — GitCanvas

> Fuente de verdad del trabajo **pendiente**. Convenciones y contexto para sesiones nuevas:
> [`CLAUDE.md`](CLAUDE.md). Todo lo completado, con su evidencia, está en
> [`ARCHIVES.md`](ARCHIVES.md). Secuencia de versiones:
> [roadmap](ROADMAP.md).

**Estado al 2026-11-30:** v0.4–v0.9.0 publicadas. La PR #24 se fusionó y el tag/GitHub Release v0.9.0 se publicó el 2026-11-23. El Validador rechazó el cierre documental por desviación de secuencia y registros ADR/CR-17; los hallazgos y la aceptación de David de conservar la secuencia actual están en `docs/verification/v0.9.md`. La cola CR-0–CR-17 está archivada; la verificación y los límites restantes están en `ARCHIVES.md`. Siguen abiertos los gates de lector, diálogos/plataformas y las comprobaciones complementarias de CR-17. v0.10 está en curso; su plan completo está aprobado por David y el Arquitecto. MV-0, MV-1 y MV-12 están cerradas; MV-13 y MV-14 figuran cerradas; MV-15 está preservada/PARTIAL y MV-19 queda planificada y bloqueada por ella. MV-G1 y MV-G2 están resueltos; V010-VERIFY-MV1-DOCS se cerró con evidencia el 2026-11-30. Crear commits permanece al final de la secuencia (objetivo v0.13). El roadmap vigente prevalece sobre asignaciones de versiones de planes anteriores.

**Estado de trabajo:** rama `dev`. Se preservan sin seguimiento `docs/audits/evidence/`,
`docs/media/`, `install-backups/` y `tools/demo/record-v05*`; no agregarlos a commits. No
crear tags ni publicar como parte de la implementación; los bumps son del flujo `/release`.

## Siguiente paso

Plan v0.10 aprobado por David y el Arquitecto ([plan](docs/plan/2026-11-29-v0.10-implementacion.md)). MV-0 y MV-1 cierran la planificación y la confirmación documental del contrato GitLab; MV-12 comparte el renderer Markdown seguro. MV-13 y MV-14 figuran cerradas en la cola; MV-15 está preservada/PARTIAL según el encargo MV-19. MV-19 queda planificada y bloqueada por la integración con QA PASS y limpieza de MV-15; MV-16/MV-17 siguen detenidas por esa cadena. MV-G1 y MV-G2 están resueltos; V010-VERIFY-MV1-DOCS se cerró el 2026-11-30 ([evidencia](docs/verification/tasks/MV-1-live-docs-2026-11-30.md)). La PR #24 fue fusionada; v0.9.0 tiene tag y GitHub Release publicados. Los gates externos sin verificar permanecen aquí y en Known limitations.

## Cola activa

### v0.10: Múltiples proveedores y vista previa Markdown

[Plan](docs/plan/2026-11-29-v0.10-implementacion.md) · [ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md) ·
[ADR 0017](docs/adr/0017-safe-markdown-preview.md) ·
[Roadmap](ROADMAP.md#registro-de-cambios-de-alcance). Plan aprobado; cola activa. Orden de ejecución: MV-0, MV-1, Markdown (MV-12–MV-15), proveedores
(MV-2–MV-11), cierre (MV-16, MV-17).

- [x] **MV-0: Plan, ADR, roadmap y cola.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-0-plan-adr-roadmap-y-cola). Plan v0.10 aprobado, ADR 0016 y 0017 aceptados, registro y fila del roadmap, esta cola. Sin código. Depende de nada. → `docs(plan): approve v0.10 implementation plan [MV-0]`
- [x] **MV-1: Confirmar el contrato documental de GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#hallazgos-de-mv-1). Casos MV-G3. Depende de MV-0. QA parciales históricos por límite de Antigravity headless: `docs/verification/tasks/MV-1-qa-r2.md` y `docs/verification/tasks/MV-1-qa-r3.md`; se conserva el historial antes de la revisión con Codex. → `docs(plan): confirm the gitlab api contract for v0.10`
- [x] **MV-12: Interfaz: renderer Markdown seguro compartido.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-12-interfaz-renderer-markdown-seguro-compartido). Casos 42–47, 49, 50. Depende de MV-0 y MV-G1 (resuelto). → `refactor(ui): share a safe markdown renderer [MV-12]`
  *Hallazgo durante la ejecución:* `comandos.rapido` detectó que `ARCHIVES.md` no registraba v0.9 como publicada (`src/docs/trabajo.test.ts`); se corrigió en `dev` (`8d8efdb`) y llegó a esta rama con el merge de `dev`.
- [x] **MV-13: Núcleo e IPC: lado anterior de cambios locales.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-13-núcleo-e-ipc-lado-anterior-de-cambios-locales). Casos 39, 41, 57, 58. Depende de MV-0. Archivos: `crates/gitcanvas-core/src/worktree.rs`, `crates/gitcanvas-core/tests/worktree.rs`, `src-tauri/src/commands/diff.rs`, `src-tauri/src/repository_tests.rs`, `src/bindings.ts`, `src/lib/ipc/`. Pruebas: `cargo test --workspace`. Aceptación: (1) en cambios preparados, Anterior devuelve HEAD y Guardada el índice; en cambios no preparados, Anterior devuelve el índice y Guardada el disco; (2) un renombrado preparado lee HEAD desde `previous_path` y el índice desde `path`; (3) omitir `version` conserva Guardada por defecto, y el IPC acepta y propaga `version` y `previous_path` con bindings regenerados sin deriva; (4) una `expected_revision` obsoleta devuelve `WorktreeChanged`, y releer con la revisión vigente devuelve el contenido actual; (5) conflicto/multistage, intent-to-add, binario/UTF-8 inválido y TooLarge en el lado Anterior devuelven los estados tipados del contrato, sin texto ni lectura del lado incorrecto; (6) pruebas de crate e IPC cubren los casos anteriores, incluidos `previous_path` distinto de `path`. → `feat(core): read the previous side of local text changes [MV-13]`
  *Recuperación 2026-11-30 autorizada por David: QA standalone del commit existente; no se repite Constructor. La integración queda sujeta a QA PASS.*
- [x] **MV-14: Interfaz: vista previa en commit e historial.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-14-interfaz-vista-previa-en-commit-e-historial). Depende de MV-12. Archivos: `src/components/FileDiffView/`, `src/components/Markdown/`, `src/i18n/locales/`, `docs/verification/`, `scripts/benchmark-markdown-ssr.mjs`, `package.json`. Pruebas: `npm run benchmark:markdown:ssr`. Aceptación: (1) `README.MD` y `notas.Markdown` muestran la opción Vista previa; (2) `readme.mdx`, `md.txt` y los archivos Markdown binarios rechazan la vista previa; (3) para un commit modificado, las pruebas verifican que Anterior/Guardada y Código/Render cambian independientemente y muestran el contenido correcto; (4) para archivos añadidos o borrados, la interfaz muestra solo el lado existente; (5) en el historial de un archivo renombrado, Anterior lee `previous_path` del primer padre; (6) un archivo >2 MiB muestra el aviso y, al expandirlo a 5 MiB, permanece en Código con aviso y Render deshabilitado; (7) un fixture patológico de hasta 2 MiB cumple el presupuesto de parseo y render SSR de producción ≤500 ms, o se reduce y documenta el umbral manteniendo disponible Código; (8) las pruebas verifican que «Archivo completo» lee `commit.id` del commit objetivo. Casos 34–38, 48, 59. → `feat(ui): preview markdown in commits and file history [MV-14]`
  *Hallazgo durante la ejecución:* el render de 4.000 blockquotes anidados desbordaba la pila. `SafeMarkdown` ahora limita a 64 niveles (acotando prefijos de blockquote por línea antes de `micromark` y aplanando en AST el excedente a texto). Medición reproducible cerca de 2 MiB (MV-D33): fixture `${"> ".repeat(1_048_570)}nested text` de 2.097.151 bytes; parseo y render SSR en 9,75 ms en build de producción (`vite build --ssr` con `NODE_ENV=production`) y 14 ms en test (`Markdown.test.tsx`), ambos ≤ 500 ms; equipo de referencia: MacBook Pro (`MacBookPro18,3`), Apple M1 Pro de 8 núcleos, 16 GB RAM, macOS 26.3, Node v22.22.3.
  *Hallazgo durante la ejecución (revisión QA):* se restauró `commit.id` para «Archivo completo» en archivos modificados, se añadieron aserciones del contenido en modo `Código` y `Render` en ambos lados (`Anterior`/`Guardada`), se mantuvo visible el aviso `diff.previewLimit` tras expandir un archivo > 2 MiB (5 MiB en modo `Código` con `Render` deshabilitado) y se alineó el baseline citado en `docs/verification/v0.10/MV-14-qa-antigravity-r2.md` con `f95614a5876e28f88099c11bc819b5e62911aff2..e272696`.
- [ ] **MV-15: Interfaz: vista previa en cambios locales y stash.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-15-interfaz-vista-previa-en-cambios-locales-y-stash). Casos 39–41, 57, 58. Depende de MV-13, MV-14. Archivos: `src/components/FileDiffView/`, `src/components/StashView/StashFileView.tsx`, `src/components/StashView/StashView.test.tsx`, `src/i18n/locales/` y sus pruebas. Pruebas: `npm test && npm run lint`. Aceptación: (1) archivos `.md` y `.markdown` en cambios preparados/no preparados y stash ofrecen Vista previa sin distinguir mayúsculas, y Código/Render alternan sin perder el lado seleccionado; (2) para cambios preparados, Anterior muestra HEAD y Guardada el índice; para cambios no preparados, Anterior muestra el índice y Guardada el disco; los archivos añadidos/eliminados muestran solo el lado existente; (3) el stash muestra exactamente los contenidos anterior y guardado del `StashContentSide` seleccionado, sin leer el worktree vivo; (4) una revisión local obsoleta no muestra contenido como vigente: presenta el estado de cambio y solo muestra el contenido tras releer con la revisión nueva; (5) renombrados preparados usan `previous_path` para Anterior desde HEAD y `path` para Guardada desde el índice; (6) conflicto/multistage, intent-to-add, binario/UTF-8 inválido y TooLarge conservan estados tipados, sin vista Render ni contenido del lado incorrecto; las pruebas cubren casos 39–41, 57 y 58 sin regresiones en el render seguro compartido. → `feat(ui): preview markdown in local changes and stash [MV-15]`
  *Estado recibido en el encargo MV-19 (2026-11-30):* MV-15 permanece PARTIAL y preservada sin integrar; intentos ordinarios agotados y extensión descartada por el Director. QA r5 en `tarea/MV-15:docs/verification/v0.10/MV-15-qa-r5.md` acredita C1–C5 y deja C6 NO VERIFICADO. No se cierra ni se autoriza otro intento desde esta planificación. Sus dependientes siguen detenidas hasta criterios previos, QA PASS, integración y limpieza.
- [ ] **MV-19: Omitir UTF-8 inválido y demostrar estados con Git e IPC reales.** Carril S. [Plan específico](docs/plan/2026-11-30-v0.10-mv-19-contenido-tipado.md). **Planificada y bloqueada:** depende de MV-15 con criterios previos y QA PASS, integrada en dev y con rama/worktree retirados; no iniciar rama, worktree ni implementación antes. Casos MV19-T1–T6, criterios propios C1–C6, decisiones MV19-D01–D05; seguimiento de MV-15/C6 y casos 39–41, 48, 57–58. Aceptación: (1) bytes UTF-8 inválidos se omiten como Binary sin texto ni reemplazos U+FFFD sintetizados, conservando límites; (2) HEAD/índice/disco y ambos lados de stash reales propagan la omisión sin leer el origen equivocado; (3) índice persistido con etapas 1/2/3 verificadas produce Conflict sin contenido; (4) dispatcher IPC real serializa estados/omisiones y text null; (5) FileDiffView y StashView nativos no muestran Render ni contenido del lado omitido, con recorrido sin mocks; (6) intent-to-add, NUL y TooLarge conservan estados, límites y expansión existentes, con suites y QA por caso. Archivos nombrados individualmente, fixture WDIO `mv19`, comandos y orden interno en el plan. Pruebas: `cargo test --workspace`, Clippy estricto, fmt, tipos/lint/formato/tests frontend, build y WDIO nativo `e2e/markdown-omissions.spec.ts`, bindings sin deriva y `python3 .dcl/dcl.py doc-check`. Una corrección y QA independiente; no sustituye el PASS de MV-15 ni integra su candidata. → `fix(core): omit invalid utf-8 file content [MV-19]`
- [x] **MV-2: Núcleo: host y fuente GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-2-núcleo-host-y-fuente-gitlab). Casos 1–5. Depende de MV-1. Archivos: `crates/gitcanvas-core/src/provider/`, `crates/gitcanvas-core/src/gitlab/`, `crates/gitcanvas-core/src/releases/source.rs`, `crates/gitcanvas-core/src/releases/cache.rs`, `crates/gitcanvas-core/src/releases/list.rs`, `crates/gitcanvas-core/src/releases/assets.rs`, `crates/gitcanvas-core/tests/`, `src/bindings.ts` (generado). Pruebas: `cargo test --workspace && npm run typecheck`. Aceptación: (1) `https://gitlab.com/Grupo/Sub/Proyecto.git` se reconoce como fuente GitLab y preserva exactamente el case en los tres segmentos; (2) si la rama tiene upstream GitLab y `origin` es GitHub, se selecciona el upstream; (3) userinfo, puertos, subdominios, SSH y hosts self-managed se rechazan como `unsupported_source`; (4) rutas de 1 o más de 20 segmentos, segmentos vacíos, `.`/`..`, segmentos que empiezan con `-`, sufijos `.git`/`.atom` y rutas de más de 255 bytes se rechazan; (5) una regla `url.*.insteadOf` efectiva que reescribe el remoto a GitLab.com se respeta y produce la fuente GitLab válida; (6) los matches de proveedor existentes en caché/lista/adjuntos son exhaustivos y mantienen igual el comportamiento GitHub; las pruebas existentes de GitHub permanecen verdes; (7) `src/bindings.ts` queda regenerado sin deriva y TypeScript compila. → `feat(core): detect gitlab.com release sources [MV-2]`
  *Hallazgo durante la ejecución:* al probar el workspace, `tauri-specta` regeneró `src/bindings.ts` para la variante GitLab de `ReleaseSource`. El binding generado se incluyó en `c39b8fe`; no se editó manualmente. Se añadió al alcance de verificación para evitar deriva en CI.
- [x] **MV-18: Núcleo: corregir Clippy del path GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-18-núcleo-corregir-clippy-del-path-gitlab). Carril S. Depende de MV-2 integrada; integrar con QA aprobado antes de repetir QA de MV-3, que requiere Clippy global. Casos MV18-1–MV18-4; decisiones MV-D12 y MV-D35. Archivos: `crates/gitcanvas-core/src/gitlab/path.rs` (parser y pruebas locales), `TASKS.md` (cierre), `docs/verification/v0.10/MV-18-qa.md` (evidencia QA). Pruebas: `cargo test --workspace`, `cargo clippy --all-targets --all-features -- -D warnings`, `cargo fmt --all --check`, `python3 .dcl/dcl.py doc-check`. Aceptación: (1) `parse` declara `#[must_use]` y la comprobación de `.atom` sigue sensible a mayúsculas, sin los dos lints; (2) las pruebas preservan case, quitan un único `.git` exacto, rechazan `.atom` efectivo y aceptan intactos `.ATOM`/`.GIT`; (3) las pruebas conservan 2–20 segmentos, 255 bytes antes de quitar `.git` y todos los rechazos existentes de segmentos/caracteres inválidos; (4) `cargo test --workspace`, Clippy estricto (`cargo clippy --all-targets --all-features -- -D warnings`), `cargo fmt --all --check` y `python3 .dcl/dcl.py doc-check` pasan con código 0 y resultados registrados, sin debilitar ni suprimir lints/warnings, antes de volver a QA de MV-3. → `refactor(core): satisfy strict clippy for gitlab paths [MV-18]`
  *Hallazgo de origen:* QA de MV-3 en `tarea/MV-3:docs/verification/v0.10/MV-3-qa.md`, baseline `bd72ca7..248c456`: Clippy devuelve 101 por `must_use_candidate` y `case_sensitive_file_extension_comparisons` heredados de MV-2, fuera del diff MV-3. No cambia el contrato GitLab path ni la aceptación de MV-2/MV-3. *Cierre:* perfil completo y comprobaciones de MV-18 aprobados en `docs/verification/v0.10/MV-18-qa-r9.md`; r7 conserva el fallo de la ejecución QA aislada y se confirmó workspace con perfil completo limpio.
- [ ] **MV-3: Núcleo: credenciales por proveedor y callback por alcance.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-3-núcleo-credenciales-por-proveedor-y-callback-por-alcance). Casos 6–12; decisiones MV-D14 y MV-D15, [ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md). Depende de MV-2 y MV-18 integradas y MV-G2 (resuelto). Archivos: `crates/gitcanvas-core/src/github/credentials.rs` (reexport compatible), `crates/gitcanvas-core/src/provider/credentials.rs`, `crates/gitcanvas-core/src/fetch.rs`, `crates/gitcanvas-core/src/actions.rs`, `crates/gitcanvas-core/src/github/clone.rs` y sus pruebas; `crates/gitcanvas-core/src/provider/mod.rs`, `src-tauri/src/commands/github.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/repository_tests.rs` y `docs/verification/v0.10/MV-3-qa-r3.md`. Pruebas: `cargo test --workspace`, `cargo fmt --all --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `npm run typecheck` y `python3 .dcl/dcl.py doc-check`. Aceptación: (1) guardar y leer tokens distintos mantiene dos entradas independientes: GitHub conserva `dev.gitcanvas.github` / `personal-access-token` y GitLab usa `dev.gitcanvas.gitlab` / `personal-access-token`; olvidar GitLab deja intacto GitHub y deja GitLab sin credencial (casos 6–7, MV-D14); (2) ningún token se devuelve, ni enmascarado, en respuestas IPC; la lectura del secreto queda interna al núcleo y no se incorpora a DTO serializable ni a URL (caso 9, MV-D14); (3) la selección de credencial REST solo permite GitHub para `https://api.github.com` y GitLab para `https://gitlab.com/api/v4`; disponer únicamente de GitHub deja una petición GitLab sin autenticación, sin reutilizar el token de otro proveedor (caso 8, MV-D14); esta tarea prueba la selección de credencial sin adelantar el cliente REST de MV-4; (4) el callback recibe el alcance de operación y ofrece el PAT GitLab únicamente en `fetch_tag` explícito a `https://gitlab.com`, con usuario no vacío y PAT como contraseña; cada tipo de credencial se ofrece como máximo una vez y una nueva solicitud tras agotarlos termina con error de autenticación (caso 10, MV-D15); (5) `pull`, `push` y clonado conservan el comportamiento v0.9: nunca ofrecen PAT GitLab, ofrecen PAT GitHub solo a `https://github.com` y mantienen el fallback SSH existente; en todos los alcances GitHub nunca recibe el token GitLab (casos 11–12, MV-D14/MV-D15); (6) pruebas con credenciales sintéticas y almacenamiento aislado cubren coexistencia/borrado independiente, ausencia de secreto en respuestas IPC existentes, selección REST por host y callback por proveedor/alcance, rechazo de HTTP, userinfo, puerto, subdominio y host ajeno, y agotamiento de intentos; las pruebas GitHub existentes siguen pasando, sin acceder a cuentas ni tokens reales. → `feat(core): isolate provider credentials by host [MV-3]`
  *Hallazgo QA r2 y corrección planificada (2026-11-30, carril S):* `git show tarea/MV-3:docs/verification/v0.10/MV-3-qa-r2.md` (`4b49729..ddbc725`): C1 PASS, C2–C6 NO VERIFICADO; MV-3 sigue abierta y MV-4 detenida. El complemento de la sección MV-3 del plan concreta MV3-D01–D04 y casos MV3-T1–T8, ligados a C1–C6/casos 6–12: dispatcher IPC real con servicio aislado, request REST construida sin envío e inspección de argumentos de la factoría de Cred. Incluir esos tres caminos compartidos con producción, conservar respuestas/contrato IPC y restricciones MV-D14/D15; sin cliente MV-4. Una corrección de MV-3 y nuevo QA r3 antes de integrar; no se inventan gates para sustituir evidencia faltante.
- [ ] **MV-4: Núcleo: cliente REST GitLab acotado.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-4-núcleo-cliente-rest-gitlab-acotado). Casos 8, 14–17. Depende de MV-3. → `feat(core): add a bounded gitlab rest client [MV-4]`
- [ ] **MV-5: Núcleo: capacidades y contrato común de releases.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-5-núcleo-capacidades-y-contrato-común-de-releases). Casos 18–20, 25, 31. Depende de MV-4. → `refactor(core): describe release providers by capability [MV-5]`
- [ ] **MV-6: Núcleo: releases y tags de GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-6-núcleo-releases-y-tags-de-gitlab). Casos 13, 18, 19, 24, 32, 52. Depende de MV-5. → `feat(core): list gitlab releases and tags [MV-6]`
- [ ] **MV-7: Núcleo: caché de releases por proveedor.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-7-núcleo-caché-de-releases-por-proveedor). Casos 21–23, 53, 60. Depende de MV-6. → `feat(core): cache gitlab releases separately [MV-7]`
- [ ] **MV-8: Núcleo: adjuntos y descargas GitLab.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-8-núcleo-adjuntos-y-descargas-gitlab). Casos 26–30, 52, 54–56. Depende de MV-6. → `feat(core): download gitlab release assets [MV-8]`
- [ ] **MV-9: IPC y bindings de proveedor y cuentas.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-9-ipc-y-bindings-de-proveedor-y-cuentas). Casos 9, 16, 52. Depende de MV-7, MV-8. → `feat(ipc): expose provider accounts and capabilities [MV-9]`
- [ ] **MV-10: Interfaz: cuentas por proveedor y acceso.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-10-interfaz-cuentas-por-proveedor-y-acceso). Casos 6, 7, 16, 33. Depende de MV-9. → `feat(ui): manage one github and one gitlab account [MV-10]`
- [ ] **MV-11: Interfaz: releases GitLab por capacidades.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-11-interfaz-releases-gitlab-por-capacidades). Casos 20, 24, 25, 28, 31, 50. Depende de MV-10, MV-12. → `feat(ui): show gitlab releases by provider capability [MV-11]`
- [ ] **MV-16: Accesibilidad, i18n y E2E.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-16-accesibilidad-i18n-y-e2e). Casos 33, 51 y recorridos. Depende de MV-11, MV-15 y MV-19 integradas con QA PASS y limpieza; detenida mientras falten. → `test(e2e): cover gitlab releases and markdown preview [MV-16]`
- [ ] **MV-17: Verificación final y documentación.** [Plan](docs/plan/2026-11-29-v0.10-implementacion.md#mv-17-verificación-final-y-documentación). Casos todos. Depende de MV-16. → `docs(verification): record v0.10 verification [MV-17]`

## Gates abiertos y seguimiento histórico

### Gates externos y seguimiento histórico (sin evidencia)

Verificaciones que no se pudieron ejecutar o documentar; conservan su plan de origen y no
bloquean el desarrollo de v0.9.

- [x] **V010-VERIFY-MV1-DOCS — Re-contrastar con docs.gitlab.com las URL y campos de «Hallazgos de MV-1».**
      **Completado 2026-11-30:** contraste en vivo de rutas, campos, scopes y límites oficiales; los límites locales y puntos que la documentación no especifica quedan distinguidos explícitamente. [Evidencia](docs/verification/tasks/MV-1-live-docs-2026-11-30.md).
- [ ] **V09-VERIFY-CR15-DOWNLOAD-PLATFORMS — Diálogo y no sobrescritura por plataforma.**
      **Pendiente, sin evidencia:** Parcial: el bundle 0.9.0 consultó GitHub real y guardó/renombró un asset de v0.8.0 en
      macOS, con SHA-256 coincidente. Falta comprobar la confirmación de sobrescritura en
      macOS y probar destino/renombrado/no sobrescritura en Linux y Windows. La matriz
      automatizada pasó en Ubuntu, macOS y Windows, pero no cubre esos diálogos reales.
      Evidencia macOS: [`seguimiento ARM64`](docs/verification/v0.9-macos-arm64-followup.md).
- [ ] **V09-VERIFY-CR17-LIVE-GITHUB — Smoke de la release publicada.**
      **Pendiente, sin evidencia:** La app 0.9.0 ya consultó GitHub real y abrió notas/Full Changelog de v0.8.0; también
      descargó un asset y comprobó su SHA-256. Tras publicar v0.9.0, falta repetir la consulta
      desde la app contra esa release, comprobar el chip estable, sus notas/adjuntos y verificar
      el SHA-256 de un asset. El gate sigue abierto hasta contar con ese smoke test.
- [ ] **V09-VERIFY-CR17-UIR05-RESTART — Persistencia tras reinicio de la app.**
      **Pendiente, sin evidencia:** Cerrar y reabrir la app instalada después de plegar Autores y Releases en una raíz;
      confirmar que cada preferencia se restaure solo para esa raíz y que la selección del
      autor/énfasis no se pierda. Serialización/restauración sí tiene cobertura automatizada;
      falta el smoke test del proceso instalado.
- [ ] **V09-VERIFY-CR17-UIR08-FOCUS-SCROLL — Retorno interactivo de foco y scroll.**
      **Pendiente, sin evidencia:** Verificar abrir/cerrar detalle y retorno a la fila con teclado/clic, conservando scroll,
      en EN/ES × claro/oscuro a 940×600 y 1440×900. E2E ya acredita Escape y retorno de foco
      en un recorrido; las capturas acreditan estados visuales, no la matriz completa de
      interacción/scroll.
- [ ] **V09-VERIFY-CR17-ASSET-RESOURCES — Descarga grande y recuperación de recursos.**
      **Pendiente, sin evidencia:** En la app instalada, descargar o cancelar un asset de 80 MiB o más del release v0.8.0
      (por ejemplo `GitCanvas_0.8.0_amd64.AppImage`, 83,077,624 bytes) y confirmar que una
      consulta y una descarga pequeña posteriores siguen funcionando y no conservan recursos
      de la transferencia. Los límites y cancelación tienen tests con fixtures; este escenario
      nativo grande aún no se ejecutó.
- [ ] **A11Y-LECTOR — Lector de pantalla real y recorridos manuales (aceptado sin verificar).**
      **Pendiente, sin evidencia:** Sin sesión real con VoiceOver, NVDA u Orca. Decisión de David del 2026-11-16: aceptar
      como no verificado y documentarlo en Known limitations; no volver a pedir esta decisión.
      Los roles/estados automatizados no sustituyen una prueba con lector real.
- [ ] **WS-17 — Conciliar verificación y publicación de v0.3.0 (seguimiento histórico).**
      *Actualización 2026-10-19:* v0.3.0 y v0.3.1 ya publicadas; CI de v0.3.1 verde.
      GRF-0 debe conciliar evidencia y comprobaciones manuales antes de cerrar el ID.
      El alcance original se conserva a continuación como registro histórico.
      **Alcance original:** Corrida de `quality` sobre
      `dev` (matriz de tres sistemas, cobertura, Clippy, bindings sin deriva, E2E nativos) y
      validación manual del flujo de pestañas en cada sistema; en macOS, también ⌘O y ⌘W.
      Después, `/release` (versión confirmada con David).
      *Alcance autorizado (2026-10-14):* solo implementación y commits locales; push,
      PR, release y matriz remota quedan fuera. Esta tarea sigue abierta deliberadamente.
      *Evidencia local:* macOS; 706 pruebas frontend (95,17% statements, 96,61% líneas;
      todos los umbrales por módulo pasan), 204 pruebas Rust con todas las features;
      cinco specs/doce pruebas E2E, incluidos temas y 200 favoritos a 940×600. Tipos de
      frontend/E2E/config, lint, formato, Clippy estricto y bindings sin deriva.
      Compilación de producción completada en macOS, sin generar instaladores.
      `npm audit --omit=dev --audit-level=high` informa cero vulnerabilidades;
      `cargo deny` y `cargo audit` terminan correctamente, conservando ocho avisos
      transitivos permitidos por la política existente (incluido glib, dependiente de Tauri
      en Linux). No se relajan lints ni políticas para esta entrega.
      → `docs: close the workspace series and record the v0.3.0 verification`

### Entregas posteriores

v0.9 contribuyentes/releases → v0.10 proveedores →
v0.11 crear/conectar repositorios → v0.12 escrituras locales seguras (base de escrituras,
stash aplicar/descartar/guardar, ramas) → v0.13 preparar/crear commits. Objetivos de
planificación, sin fechas ni bumps. Desglosar cada entrega al prepararla siguiendo el
roadmap y los acuerdos existentes. Crear o retirar worktrees sigue reservado sin versión.

## Cómo se usa este archivo

- **Una tarea = un commit.** El ID de la tarea es estable para siempre: no se renumera
  nunca, y si se cancela se deja `~~tachada~~` con el motivo.
- **Cada tarea se marca `[x]` en el mismo commit que la implementa.** Nunca por lotes al
  final: el valor del archivo es que su estado sea cierto en cualquier punto del
  historial, para que una sesión nueva haga `git pull` y sepa exactamente dónde está.
- Cuando aparece algo que el plan no previó, se anota bajo la tarea con
  `*Hallazgo durante la ejecución:*`. Eso evita que la próxima sesión repita el error.
- La flecha `→` de cada tarea es el mensaje de commit exacto que le corresponde.
- Ciclo completo (cómo nace una cola, cuándo pasa a `ARCHIVES.md`, gates externos):
  [protocolo de trabajo](docs/protocolo-trabajo.md).

---
