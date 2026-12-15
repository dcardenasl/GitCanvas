# MV-13: cierre con límite

Fecha: 2026-11-29.

## Decisión del director estratégico

Se cierra el trabajo de MV-13 con límite después de seis intentos. No se autoriza otro
intento. El código y sus pruebas quedan preservados en `tarea/MV-13`; la tarea no se integra
en `dev` porque no hay un resultado `PASS` de QA emitido por `dcl ciclo`. El QA PARTIAL
registrado en [MV-13-qa.md](../v0.10/MV-13-qa.md) no cumple la precondición de integración.

## Evidencia

- `f46cf0a` implementa la lectura del lado anterior y `298b56a` añade pruebas IPC para el
  lado no preparado, intent-to-add, binario y conflictos en `previous_path`.
- Intento 4, `45f8a0ff1063781b`: Constructor creó `298b56a`; el ciclo terminó antes de QA
  porque el informe anterior sin seguimiento `MV-13-qa-r3.md` dejó sucio el worktree.
- Intento 5, `4ea5346a545be115`: Constructor no necesitó cambios. QA devolvió `PARTIAL`
  porque el paquete generado no contenía el texto de los criterios de la matriz ni pruebas
  Rust. Se conserva el informe completo en `docs/verification/v0.10/MV-13-qa.md`.
- Intento 6, `98b151beb98e795e`: el paquete sí incluyó los casos 39, 41, 57 y 58 y comandos
  Rust. El Constructor informó que `npm test`, lint, formato, pruebas de crate e IPC, y
  `doc-check` pasaron; el runner no lanzó QA porque el informe PARTIAL del intento 5 seguía
  sin commit en la ruta de salida y el worktree estaba sucio. Por ello, esos resultados no
  son una revisión QA independiente.
- El protocolo de reanudación autorizó dos intentos adicionales y después uno más, con
  Constructor Codex y QA Claude; el total autorizado fue seis. No queda presupuesto de
  intentos.

## Límites y seguimiento

- No se acredita QA PASS para el diff completo ni se integra MV-13 en `dev`.
- El worktree y la rama se conservan; no se descarta trabajo ni se hace push.
- El director escala la sesión a MV-14, que es independiente de MV-13 y ya tiene su
  dependencia MV-12 integrada en `dev`. Esto mantiene el orden aprobado y no cierra ni
  reordena la versión.
- MV-15 y las tareas posteriores que dependen de MV-13 no pueden arrancar desde `dev` hasta
  que exista un cierre QA conforme al protocolo. No se crea una excepción al límite vigente.
