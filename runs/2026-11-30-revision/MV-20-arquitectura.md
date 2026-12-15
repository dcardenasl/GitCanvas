# MV-20 — Revisión de Arquitectura

Fecha: 2026-11-30. Proyecto: GitCanvas. Base revisada: `dev` en `13dbfcda7e00254246af6c67724a05b4e99db86d`. Tarea: MV-20.

## Veredicto

**Plan técnico aprobado para implementar.** La tarea conserva íntegramente MV-15 C1–C6 y MV19-T1–T6; elimina la dependencia circular entre MV-15 y MV-19; nace desde `dev`; y exige QA independiente sobre el SHA final antes de integrar o retirar las ramas. No requiere un ADR de producto nuevo. La aceptación todavía está pendiente de ejecución: esta revisión no prueba código, suites ni WDIO.

## Matriz revisada

| Criterio | Veredicto documental | Evidencia del plan |
|---|---|---|
| MV20-T1 / MV-15 C1 | PASS documental | Alternancia Código/Render y lado local/stash en componentes y catálogos. |
| MV20-T2 / MV-15 C2 | PASS documental | Orígenes HEAD/índice/disco y cambios añadidos/eliminados con marcadores distintos. |
| MV20-T3 / MV-15 C3 | PASS documental | Stash inmutable a través de `StashContentSide`; no lee worktree vivo. |
| MV20-T4 / MV-15 C4 | PASS documental | Revisión obsoleta, ocultamiento de contenido previo y relectura. |
| MV20-T5 / MV-15 C5 | PASS documental | Renombrado preparado usa `previous_path` en Anterior y `path` en Guardada. |
| MV20-T6 / MV-15 C6 | PASS documental | Conserva las seis pruebas MV19-T1–T6, sin reducir conflictos, intent-to-add, NUL, UTF-8 inválido ni TooLarge. |
| MV19-T1 | PASS documental | Lector UTF-8 estricto y límites; cubre impacto en blobs de commit. |
| MV19-T2 | PASS documental | HEAD/índice/disco/stash reales con marcadores distintos y origen correcto. |
| MV19-T3 | PASS documental | Índice multistage persistido, etapas 1/2/3 y reapertura. |
| MV19-T4 | PASS documental | Dispatcher IPC real y serialización de estados/text null. |
| MV19-T5 | PASS documental | Recorrido WDIO nativo con fixture real, sin mocks de invoke. |
| MV19-T6 | PASS documental | Intent-to-add, NUL, TooLarge, expansión y suites con resultados tipados. |

## Condiciones operativas

- MV-12, MV-13 y MV-14 están integradas en `dev`; la rama MV-20 se creó desde el SHA de base registrado arriba.
- MV-15 continúa PARTIAL. Su bundle y registros locales se preservaron con manifiesto SHA; no se integra ni se marca PASS por esta revisión.
- El presupuesto vigente y la excepción Codex/Codex por instrucción expresa de David constan en `MV-20-presupuesto-director.md`. Constructor y QA deben ejecutarse en contextos independientes mediante etapas DCL; `dcl ciclo` no se usará para sortear su rechazo de proveedor.
- El puente WDIO está configurado con `@wdio/tauri-service`; su ejecución nativa en macOS permanece no verificada, pero no se identificó un bloqueo técnico para iniciar.

Los veredictos de la matriz son cobertura documental del plan, no resultados del producto ni aceptación ejecutada. Sin cambios en código durante esta revisión.
