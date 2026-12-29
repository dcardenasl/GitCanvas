# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** EL-9  
**Revisión:** r3  
**Baseline revisado:** `455c0152479cfca0b8864a96a75ed12beb29d7c4..e0673d9ee0282470826ff7089c4e7f9c63a9bb1c`  
**Alcance:** Acciones de stash en la sección, las filas y el inspector; confirmación y deshacer; diálogos de guardar y crear rama; teclado; cadenas en español e inglés.

### Contexto recibido

- Plan y aceptación: paquete DCL de EL-9, con seis criterios C1..C6.
- Diff y baseline: diff entregado para EL-9; baseline inicial `455c0152479cfca0b8864a96a75ed12beb29d7c4`; commit revisado `e0673d9ee0282470826ff7089c4e7f9c63a9bb1c`.
- Contexto adicional del entorno QA: revisión previa r2 informó H1 contra C1. Al contrastarlo con el criterio literal, C1 pide guardar en la sección y en el inspector; pide aplicar, aplicar y quitar y descartar en el inspector y en la fila. No exige guardar en cada fila. Por tanto, el hallazgo previo no corresponde a la aceptación y no requiere un cambio del Constructor.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Guardar se ofrece en la sección de stash y en el inspector; el inspector y la fila ofrecen aplicar, aplicar y quitar y descartar. | `src/components/StashView/StashView.test.tsx`, “offers the stash writes on the row and in the inspector, operable by keyboard”: aserciones de botones dentro de `rowItem` y `detail`; la aserción `getAllByRole(... "Guardar cambios como stash")` espera una oferta en la sección. `src/components/StashView/StashActions.test.tsx`, “offers save, apply, apply and remove and discard for a stash” y “offers only save without a stash”: verifica los controles disponibles. | PASS | no |
| C2 | Descartar pide confirmación con el mensaje y el SHA y devuelve el foco al cerrar. | `src/components/StashView/StashActions.test.tsx`, “asks before discarding, naming the message and the SHA, and returns focus”: las aserciones comprueban el mensaje, `Commit ${entry.stash_id.slice(0, 12)}`, que no se descarta al cancelar y que `document.activeElement` vuelve a `discard`. “discards after confirming, returns focus and offers undo” comprueba el descarte confirmado y el foco devuelto. | PASS | no |
| C3 | El deshacer solo se ofrece mientras el objeto existe. | `src/components/StashView/StashActions.test.tsx`, “stops offering undo once the object cannot be recovered”: espera que desaparezca el botón “Deshacer” tras `NotRecoverable`. `src/state/stashWrites.test.tsx`, “withdraws the undo when the object is gone”: comprueba `undo` nulo y que una llamada posterior no llega al backend. | PASS | no |
| C4 | Todas las cadenas existen en español e inglés y las acciones se operan con teclado. | `src/components/StashView/StashActions.test.tsx`, “exist in Spanish and English alike”: compara las claves ordenadas de `esStash.actions` y `enStash.actions`. “operates apply and pop from the keyboard”: verifica foco, Enter para aplicar y Espacio para aplicar y quitar. `src/components/StashView/SaveStashDialog.test.tsx`, “starts filled with new files included, and Enter saves”, verifica Enter en el diálogo; `src/components/StashView/StashView.test.tsx`, “offers the stash writes on the row and in the inspector, operable by keyboard”, abre el diálogo de descarte con Enter. | PASS | no |
| C5 | Guardar abre un diálogo con mensaje rellenado e “incluir archivos nuevos” marcado, y Enter guarda. | `src/components/StashView/StashActions.test.tsx`, “opens with the message filled and new files included, and Enter saves”: comprueba el valor `main`, la casilla marcada y la llamada a `saveStash` con `message: "main wip"` e `include_untracked: true` tras Enter. `src/components/StashView/SaveStashDialog.test.tsx`, “starts filled with new files included, and Enter saves”: comprueba mensaje, casilla y llamada a `onSave("feature", true)`. | PASS | no |
| C6 | Un rechazo de aplicar o aplicar y quitar ofrece crear una rama desde el stash y avisa si antes se guardarán los cambios locales. | `src/state/stashWrites.test.tsx`, “offers a branch when apply is refused” y “offers a branch with the pop origin when pop is refused”: comprueba la oferta y, para pop, el origen. `src/components/StashView/StashActions.test.tsx`, “warns that local changes are saved first when they caused the refusal” y “warns that local changes may be saved first for other refusals”: comprueba ambos avisos. “creates the branch keeping the origin of a refused pop” comprueba la creación con origen `Pop`. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 117 archivos de pruebas y 1130 pruebas pasaron. Salida adjunta del runner. |
| `npm run lint` | 0 | PASS; salida adjunta del runner. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | El paquete adjunta código de salida 0 para el perfil completo; no adjunta un resumen de salida. |

### Hallazgos

- H1 de r2 queda resuelto: el hallazgo anterior interpretó que C1 exigía guardar en cada fila, pero el criterio recibido exige guardar en la sección y el inspector. El diff y las pruebas cubren esos controles y las acciones de cada fila.

## Observaciones no bloqueantes

Ninguna.

## Límites y gates pendientes

- No se ejecutaron comandos en esta revisión. Los códigos y resultados de Suites corresponden a las salidas adjuntas por el runner.
- No quedan puntos de aceptación sin evidencia adjunta que requieran proponer un gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashView.test.tsx, “offers the stash writes on the row and in the inspector, operable by keyboard”: aserciones dentro de rowItem y detail comprueban aplicar, aplicar y quitar y descartar; getAllByRole comprueba guardar en la sección. StashActions.test.tsx comprueba los controles disponibles.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “asks before discarding, naming the message and the SHA, and returns focus”: aserciones de mensaje, SHA y document.activeElement; “discards after confirming, returns focus and offers undo” comprueba confirmación y foco.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “stops offering undo once the object cannot be recovered”: espera desaparición del botón Deshacer. src/state/stashWrites.test.tsx, “withdraws the undo when the object is gone”: comprueba undo nulo y que no se vuelve a llamar al backend.","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “exist in Spanish and English alike”: compara las claves de ambas traducciones; “operates apply and pop from the keyboard”: comprueba foco, Enter y Espacio. SaveStashDialog.test.tsx y StashView.test.tsx comprueban operaciones con teclado.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “opens with the message filled and new files included, and Enter saves”: aserciones de mensaje, casilla marcada y saveStash tras Enter. SaveStashDialog.test.tsx, “starts filled with new files included, and Enter saves”: comprueba onSave con mensaje y opción de archivos nuevos.","accion":"ninguno"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"src/state/stashWrites.test.tsx, “offers a branch when apply is refused” y “offers a branch with the pop origin when pop is refused”: comprueba oferta y origen. StashActions.test.tsx comprueba ambos avisos y creación de rama tras rechazo de pop.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C1","bloqueante":false,"responsable":"ninguno","detalle":"Resuelto: la interpretación de r2 exigía guardar en cada fila, pero el criterio C1 pide guardar en la sección y el inspector. El diff y las pruebas recibidas cubren la aceptación literal." ,"estado":"resuelto"}]}
```
