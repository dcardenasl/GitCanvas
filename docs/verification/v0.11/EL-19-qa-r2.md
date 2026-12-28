## Veredicto: FAIL

**Tarea:** EL-19
**Revisión:** 2 (según el nombre de salida solicitado; el paquete no incluye `revision_previa`)
**Baseline revisado:** `d99afbe..47b27ff` (según el paquete)
**Alcance:** criterios C1 y C2 de EL-19 sobre el diff entregado, más lectura de `Sidebar.tsx`, `Sidebar.test.tsx` y `BranchActions.tsx` para contrastar el cableado.

### Contexto recibido

- Plan y aceptación: EL-19 según el paquete (carril S, depende de EL-15). Criterios (1) y (2) con `npm test && npm run typecheck && npm run lint`. No abrí el documento de plan referenciado.
- Diff y baseline: diff entregado en el paquete (`@texto-literal-1`), baseline `d99afbe`, commit revisado `47b27ff`.
- Contexto adicional del entorno QA: ninguno. QA no ejecutó ningún comando en esta revisión. Las lecturas de archivos fueron de código fuente, sin ejecución. El paquete no incluye `revision_previa`, así que no pude contrastar una lista consolidada previa.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | para una rama usada por otro worktree el diálogo nombra el worktree, no llama a la vista previa y no ofrece eliminar; Pruebas: `npm test && npm run typecheck && npm run lint`. | Prueba `explains a branch open in another worktree without previewing or offering to delete` (`src/components/Sidebar/BranchActions.test.tsx:310-325`). Aserciones: `:318` el diálogo contiene `feature-wt`; `:319` contiene `topic`; `:320` `previewBranchDeletion` no fue llamado; `:321` no existe botón `/Eliminar/`; `:323` el diálogo se cierra. **Pero** la prueba pasa el worktree a mano a `openDeleteBranch("topic", TIP, "feature-wt")` (`:314`), así que no prueba la detección desde la barra lateral. El cableado `src/components/Sidebar/Sidebar.tsx:317-326` (búsqueda de `occupied` con `worktreeUsesBranch` y `tree.root !== path`, y paso de `occupied?.name`) no tiene prueba en el diff. En `src/components/Sidebar/Sidebar.test.tsx:497-503` solo hay una prueba de rama sin worktree. | FAIL | sí |
| C2 | una rama sin worktree conserva la confirmación actual; Pruebas: `npm test && npm run typecheck && npm run lint`. | `src/components/Sidebar/Sidebar.test.tsx:497-503`: `toEqual({kind:"delete", branch:"main", tip: MAIN_TIP})`. Un campo `worktree` definido haría fallar esta aserción. Confirmación existente: `src/components/Sidebar/BranchActions.test.tsx:332-338` (`getByRole("button", { name: "Eliminar rama" })`). Ruta de código: `src/components/Sidebar/BranchActions.tsx:603` (`dialog.worktree === undefined` → `DeleteBranchDialog`). | PASS | no |

Sobre C1: el código del cableado se lee como correcto y sigue el mismo patrón que `Sidebar.tsx:257`. El fallo es de evidencia, no de comportamiento observado. Ninguna prueba del diff ni de la suite existente ejercita la detección del worktree que ocupa la rama desde la barra lateral, y el criterio describe ese flujo.

## Suites

QA no ejecutó ninguna suite en esta revisión. Las filas siguientes son salidas adjuntas por el runner en el HEAD de la entrega.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` (registrado por el runner) | 0 | 119 archivos y 1164 pruebas en PASS. |
| `npm run typecheck` (registrado por el runner) | 0 | `tsc --noEmit` sin errores en la salida adjunta. |
| `npm run lint` (registrado por el runner) | 0 | `eslint . --max-warnings=0` sin errores en la salida adjunta. |
| `npm test && npm run typecheck && npm run lint` (registrado por el runner) | 0 | Las tres etapas en código 0. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` (perfil completo, registrado por el runner) | 0 | Código 0 según el runner. La salida adjunta muestra nombres de pruebas y doc-tests sin recuento de resultados. QA no lo verificó ni lo ejecutó, y el diff no toca Rust. |

### Hallazgos

- **H1 (bloqueante, criterio C1).** Evidencia: `src/components/Sidebar/Sidebar.tsx:317-326` implementa la búsqueda del worktree ocupante y el paso de `occupied?.name`. `src/components/Sidebar/Sidebar.test.tsx:497-503` solo prueba una rama sin worktree. `src/components/Sidebar/BranchActions.test.tsx:314` pasa el worktree directamente. Impacto: una regresión en `worktreeUsesBranch` o en la exclusión `tree.root !== path` no la detectaría ninguna prueba, y el criterio C1 no queda demostrado para el flujo desde la barra lateral. No es un defecto observado: el código parece correcto.
  Siguiente acción: el Constructor debe añadir en `src/components/Sidebar/Sidebar.test.tsx` una prueba con un segundo worktree cuyo `head` sea `{ kind: "branch", reference: "refs/heads/<rama>" }`. Debe abrir «Eliminar rama…» sobre esa rama y afirmar que el diálogo es `{ kind: "delete", branch, tip, worktree: <nombre del worktree> }` y que no aparece el botón de eliminar. Conviene añadir un caso en que el worktree actual sea el que tiene la rama, para cubrir la exclusión `tree.root !== path`.
- Ninguno más bloqueante.

## Observaciones no bloqueantes

- La aserción `expect(dialog.textContent).toContain("topic")` en `src/components/Sidebar/BranchActions.test.tsx:319` es débil, porque el título ya contiene la rama. No altera el veredicto.
- No revisé el caso de una rama que está abierta en el worktree actual. Queda fuera de los criterios.

## Límites y gates pendientes

- QA no ejecutó comandos. Todo resultado de suites proviene del runner.
- No verifiqué en la aplicación real, con dos worktrees, que «Eliminar rama…» muestre el nombre del worktree.
  Gate propuesto: `Vxx-VERIFY` (el Mantenedor asigna el número): «EL-19: con dos worktrees, «Eliminar rama…» sobre la rama abierta en el otro muestra el nombre del worktree, no ofrece eliminar y solo permite cerrar.»
- El perfil de Rust lo reportó el runner; QA no lo verificó.
- No pude contrastar la lista de una revisión previa porque el paquete no la incluye.

### Veredictos por criterio

C1: FAIL
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "FAIL", "criterios": [{"id": "C1", "resultado": "FAIL", "responsable": "constructor", "evidencia": "src/components/Sidebar/Sidebar.tsx:317-326 (cableado de worktree ocupante sin prueba); src/components/Sidebar/Sidebar.test.tsx:497-503 (solo rama sin worktree); src/components/Sidebar/BranchActions.test.tsx:314 (worktree pasado a mano, no detectado desde la barra lateral)", "accion": "Añadir en src/components/Sidebar/Sidebar.test.tsx una prueba con un worktree secundario en refs/heads/<rama>: abrir «Eliminar rama…» y afirmar worktree en el diálogo, sin botón de eliminar; cubrir también el worktree actual."}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "src/components/Sidebar/Sidebar.test.tsx:499-503 (toEqual sin worktree); src/components/Sidebar/BranchActions.test.tsx:338 (botón Eliminar rama presente); src/components/Sidebar/BranchActions.tsx:603 (ruta sin worktree)", "accion": "ninguno"}], "hallazgos": [{"id": "H1", "criterio": "C1", "bloqueante": true, "responsable": "constructor", "detalle": "Falta prueba del cableado Sidebar.tsx:317-326 que detecta el worktree que ocupa la rama y pasa su nombre a openDeleteBranch. Las pruebas existentes pasan el worktree a mano o solo cubren una rama sin worktree."}]}
```
