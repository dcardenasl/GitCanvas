# MV-21 / MV-21b — manifiesto de procedencia

Este manifiesto completa el registro de procedencia que exige
[`MV-21`](../../docs/plan/2026-11-30-v0.10-mv-21-credenciales.md). Se reconstruyó con
artefactos ya versionados y objetos Git disponibles; no atribuye una importación línea a
línea que estos artefactos no demuestren.

## Identificadores comprobados

- **Baseline de la candidata MV-21b:** `80912471d498b10fd3f35c985f4ad12a3fed2ce9`
  (padre de `c4347fd0d2aa7187dfcfa0ade5786257eb34ef3f`).
- **Candidata MV-21b:** `c4347fd0d2aa7187dfcfa0ade5786257eb34ef3f`.
- **SHA fuente declarada para el trabajo de credenciales:**
  `86b7f29c7f95c59f88c14d210e054752a12533de`; el objeto existe en esta base Git.
- **Paquete constructor de MV-21:**
  [`MV-21-constructor-package.json`](MV-21-constructor-package.json), cuyo campo
  `procedencia.sha` declara el SHA fuente y enumera los diez archivos que siguen.

## Archivos del alcance

1. `crates/gitcanvas-core/src/actions.rs`
2. `crates/gitcanvas-core/src/fetch.rs`
3. `crates/gitcanvas-core/src/github/clone.rs`
4. `crates/gitcanvas-core/src/github/credentials.rs`
5. `crates/gitcanvas-core/src/provider/credentials.rs`
6. `crates/gitcanvas-core/src/provider/mod.rs`
7. `src-tauri/src/command_invariant_tests.rs`
8. `src-tauri/src/commands/github.rs`
9. `src-tauri/src/lib.rs`
10. `src-tauri/src/repository_tests.rs`

`git diff-tree` confirma que el cambio de `c4347fd` afecta exactamente estos diez
archivos. El historial de MV-3 quedó preservado en
[`MV-3-preservation/`](MV-3-preservation/): `MV-3.bundle` contiene la rama
`archivo/MV-3-escalada-2026-11-30` hasta `a4d8dc8007239579208d29cab4ec6327fbe62693`
y `git bundle verify` confirmó que está completo. La rama conserva los informes QA
r1–r5. `MV-3-dcl-records.tgz` preserva seis eventos, cuatro registros de etapa y los
artefactos de respaldo disponibles. Los hashes y límites están en
[`manifest.json`](MV-3-preservation/manifest.json).

El respaldo de código bajo `.dcl/respaldos/MV-3/` existe solo para el intento 1, que
terminó `constructor_incompleto` por deriva del mensaje de commit. Hay dos autorizaciones
para rondas adicionales, pero no existen respaldos de código para los intentos 2–5; el
bundle sí conserva sus informes QA versionados r1–r5. Este registro no afirma que los
artefactos ausentes existan.

Comparación de blob Git por archivo entre el SHA fuente declarado y el candidato:

| Archivo | Blob en `86b7f29` | Blob en `c4347fd` | Resultado |
|---|---|---|---|
| `crates/gitcanvas-core/src/actions.rs` | `349906978c77e43dfeb299b43846d01031e80c93` | `349906978c77e43dfeb299b43846d01031e80c93` | idéntico |
| `crates/gitcanvas-core/src/fetch.rs` | `4f80cd08fe9bc7a6154ec907419c0746654ada0c` | `4f80cd08fe9bc7a6154ec907419c0746654ada0c` | idéntico |
| `crates/gitcanvas-core/src/github/clone.rs` | `3c6fd2bebd51f2ed5c54d2bde43dc9cc8be8df9e` | `3c6fd2bebd51f2ed5c54d2bde43dc9cc8be8df9e` | idéntico |
| `crates/gitcanvas-core/src/github/credentials.rs` | `49ff88026f76ac22922a018d7c465ff5329af929` | `29635e266010f5cee0ee0ffa57d4a39ba9cf81d2` | adaptado |
| `crates/gitcanvas-core/src/provider/credentials.rs` | `db3a2dd39107897aaa95336b4e38515a0c76c63c` | `9dbb0dfb73f59394173a8b91e2829e99391d62c7` | adaptado |
| `crates/gitcanvas-core/src/provider/mod.rs` | `08690c294883afb4d12214bd097b17d530a9b43a` | `08690c294883afb4d12214bd097b17d530a9b43a` | idéntico |
| `src-tauri/src/command_invariant_tests.rs` | `b39f58089844953564acdda5da9cc8657df3e1e5` | `8955a43ea02b4a1327d8946f0e846e2f4d2602d9` | adaptado |
| `src-tauri/src/commands/github.rs` | `5955a3242d68a7b39e8556ddc8c88ee2377a6eb8` | `a9ac8fbaeb86e77bad5f074ec92385042691120e` | adaptado |
| `src-tauri/src/lib.rs` | `35ddcef0adc274543113047dfc197f6b8b3af7e2` | `35ddcef0adc274543113047dfc197f6b8b3af7e2` | idéntico |
| `src-tauri/src/repository_tests.rs` | `084b06f104a3899a632f305a2536480ef270f369` | `1ff37d900c044a442348bdaf75940e7db0ec7b44` | adaptado |

## Límite de la evidencia

El paquete MV-21 vincula el SHA fuente con el alcance; los blob IDs permiten reproducir
esta comparación. Cinco archivos se adaptaron y cinco comparten el mismo objeto Git. El
bundle certifica el historial versionado y el tgz los registros enumerados; esto no
reemplaza la revisión de QA de esos objetos y del diff de la candidata.
