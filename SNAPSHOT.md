# GitCanvas: Snapshot

> Actualizado: 2026-12-02 · Lo escribe `cerrar-sesion`; lo lee `abrir-sesion` y `./dcl hoy`.
> Mantenerlo corto: esto no es un registro, es la forma de retomar en frío.

## Dónde quedé

`MV-20-5c` está integrada en `dev` como `605a89f`, con [QA independiente PASS](docs/verification/v0.10/MV-20-5c-qa.md) sobre `fa93c7a`. Se archivó la fila y se retiró su worktree. GitCanvas usa el runner central `607ce8f`; la autorización para ejecutar el perfil exacto `npm test && cargo test --workspace` fuera del sandbox del runner se registró en `de59eb1`.

v0.9.0 sigue publicada y v0.10 está pendiente de cierre. `MV-20-2` (`57bd44f`) y `MV-20-3` (`4de0991`) tienen PASS técnicos de Claude y su conformidad operativa se conserva como decisión pendiente.

## Próximo paso

Conciliar el presupuesto agregado y resolver la conformidad de `MV-20-2` y `MV-20-3` antes de reabrir despachos para MV-20.

## Bloqueos

La autorización de David cubrió una ronda de QA en Codex con la sesión ChatGPT Plus, ya ejecutada en `MV-20-5c`. El presupuesto agregado inicial de QA fue 200.000 tokens. Los registros de `MV-20-2/3` suman 1.689.142 tokens y la telemetría de la ronda nueva quedó sin medir. Una nueva ronda requiere presupuesto autorizado.

## Decisiones pendientes de David

- ¿Autorizas abrir en DCL OS una tarea para admitir QA Codex independiente después de Constructor Codex? Recomendación: sí, preservando separación de contexto; no cambiar a Claude ni alterar el runner por fuera del proceso.
- ¿Ratificas los PASS técnicos de MV-20-2/3 pese al proveedor distinto? Recomendación: conservar los commits y no reconocer conformidad operativa hasta QA Codex o una excepción expresa.

## Verificado y no verificado

- Sobre `fa93c7a`, el perfil oficial `npm test && cargo test --workspace` salió 0. Pasaron ESLint, `doc-check` y los dos casos WDIO nativos de omisiones en Markdown.
- Ejecución `f06b7f66697a380b`: QA Codex `PASS` en C1–C5 y tracking completo. La sesión confirmó autenticación de ChatGPT Plus. El runner solicitó Luna con esfuerzo medio. La selección efectiva y la telemetría de tokens quedaron sin verificar.
- La repetición de Vitest por QA quedó bloqueada por el entorno de solo lectura. El informe registra ese fallo y la evidencia de ejecución local que sustenta el PASS.
- `avanzar MV-20-5c` pasó el perfil sobre el árbol de integración. El contenido de la entrega en `605a89f` coincide con `fa93c7a`; el informe viajó con la integración.
- Quedan pendientes las suites finales de v0.10 y la conciliación del gasto agregado.

## Comandos para retomar

```bash
git branch --show-current
git log --oneline -5
git status -sb
python3 .dcl/dcl.py doc-check
/Users/davidcardenas/Developer/dcl-os/dcl worktree listar --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas
```
