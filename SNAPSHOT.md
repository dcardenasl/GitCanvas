# GitCanvas: Snapshot

> Actualizado: 2026-12-02 · Lo escribe `cerrar-sesion`; lo lee `abrir-sesion` y `./dcl hoy`.
> Mantenerlo corto: esto no es un registro, es la forma de retomar en frío.

## Dónde quedé

`MV-20-5c` está integrada en `dev` como `605a89f`, con [QA independiente PASS](docs/verification/v0.10/MV-20-5c-qa.md) sobre `fa93c7a`. Se archivó la fila y se retiró su worktree. GitCanvas usa el runner central `607ce8f`; la autorización para ejecutar el perfil exacto `npm test && cargo test --workspace` fuera del sandbox del runner se registró en `de59eb1`.

v0.9.0 sigue publicada y v0.10 está pendiente de cierre. `MV-20-2` (`57bd44f`) y `MV-20-3` (`4de0991`) tienen PASS técnicos de Claude y su conformidad operativa se conserva como decisión pendiente.

## Próximo paso

Decisiones de MV-20 resueltas por el Director el 2026-12-02 ([registro](runs/2026-12-02-director-mv20/DECISION.md)): MV-20-2/3 conformes, presupuesto de QA conciliado, ningún despacho de MV-20 se reabre. v0.10 NO está a solo suites finales: en TASKS.md hay 21 `[ ]` y 8 `[~]`. MV-3, MV-15 y MV-19 están tachadas y supersedidas (MV-21 y MV-20); no cuentan. Abiertas vigentes: MV-21 (carril S, worktree `tarea/MV-21` en 2963fb0, sin código), MV-4 a MV-11, MV-16 y MV-17. Orden vigente sin cambios: MV-21, luego MV-4 a MV-11, cierre MV-16 y MV-17. Las `[~]` son cierres con límite con sucesora integrada. Los demás `[ ]` son gates de verificación (V09-VERIFY-*, A11Y-LECTOR, WS-17), no tareas.

## Bloqueos

Ninguno de MV-20. El presupuesto de QA de MV-20-2/3 fue 23.485 tokens sin caché (1.689.142 brutos con caché) frente a 200.000. Tokens del Constructor y de QA en MV-20-5c: no medidos. Excepción temporal de proveedor Claude/Claude (2026-12-02, Codex sin tokens) descrita en el registro.

## Decisiones pendientes de David

Ninguna.

## Verificado y no verificado

- Sobre `fa93c7a`, el perfil oficial `npm test && cargo test --workspace` salió 0. Pasaron ESLint, `doc-check` y los dos casos WDIO nativos de omisiones en Markdown.
- Ejecución `f06b7f66697a380b`: QA Codex `PASS` en C1–C5 y tracking completo. La sesión confirmó autenticación de ChatGPT Plus. El runner solicitó Luna con esfuerzo medio. La selección efectiva y la telemetría de tokens quedaron sin verificar.
- La repetición de Vitest por QA quedó bloqueada por el entorno de solo lectura. El informe registra ese fallo y la evidencia de ejecución local que sustenta el PASS.
- `avanzar MV-20-5c` pasó el perfil sobre el árbol de integración. El contenido de la entrega en `605a89f` coincide con `fa93c7a`; el informe viajó con la integración.
- Quedan pendientes las suites finales de v0.10 y la conciliación del gasto agregado.
- Director 2026-12-02: `agy usage` da 100% de cuota semanal y de cinco horas y devuelve datos de cuenta (hay sesión). `gemini-4-argon-medium` no existe en `agy models`; se fijó `gemini-4-neon-medium` en DCL OS. No se ha ejecutado aún un QA real con Antigravity: sin verificar.
- Bloqueadas mientras no haya Antigravity operativo verificado o tokens de Codex: MV-4 a MV-11, MV-16 y MV-17 (plan L, la excepción Claude/Claude solo cubre carril S). MV-21 (carril S) puede avanzar bajo la excepción.

## Comandos para retomar

```bash
git branch --show-current
git log --oneline -5
git status -sb
python3 .dcl/dcl.py doc-check
/Users/davidcardenas/Developer/dcl-os/dcl worktree listar --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas
```
