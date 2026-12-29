# Informe de QA de tarea

## Veredicto: FAIL

**Tarea:** EL-9  
**Revisión:** r2  
**Baseline revisado:** `a3474f831d3026670440a74ca8217ed916227418..cb731593af63628c172a789502eb5cfada1d919a`  
**Alcance:** Acciones de stash en el inspector y la lista, confirmación y deshacer, diálogos de guardar y crear rama, teclado y cadenas en español e inglés.

### Contexto recibido

- Plan y aceptación: EL-9, matriz de seis criterios.
- Diff y baseline: diff del paquete entre el baseline inicial y `cb731593af63628c172a789502eb5cfada1d919a`.
- Contexto adicional del entorno QA: ninguno. No se ejecutaron comandos; se revisaron el diff y las salidas adjuntas.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | El inspector y la fila del stash ofrecen guardar, aplicar, aplicar y quitar y descartar. | `src/components/StashView/StashView.test.tsx`, prueba “offers the stash writes on the row and in the inspector…”: comprueba los tres botones de acción en la fila y los cuatro en el inspector. `src/components/StashView/StashSection.tsx:152`: la fila monta `StashActions` con `showSave={false}`, así que no ofrece guardar. | FAIL | sí |
| C2 | Descartar pide confirmación con el mensaje y el SHA y devuelve el foco al cerrar. | `src/components/StashView/StashActions.test.tsx`, “asks before discarding…”: `getByText("On main: saved work")`, `getByText(\`Commit ${entry.stash_id.slice(0, 12)}\`)` y, al cancelar, `expect(document.activeElement).toBe(discard)`. “discards after confirming…” comprueba el retorno del foco tras confirmar. | PASS | no |
| C3 | El deshacer solo se ofrece mientras el objeto existe. | `src/components/StashView/StashActions.test.tsx`, “stops offering undo once the object cannot be recovered”: tras `NotRecoverable`, espera que `queryByRole("button", { name: "Deshacer" })` sea `null`. `src/state/stashWrites.test.tsx`, “withdraws the undo when the object is gone”: comprueba `undo` nulo y que una llamada posterior no llega al backend. | PASS | no |
| C4 | Todas las cadenas existen en español e inglés y las acciones se operan con teclado. | `src/components/StashView/StashActions.test.tsx`, “exist in Spanish and English alike”: compara las claves de `esStash.actions` y `enStash.actions`. “operates apply and pop from the keyboard” prueba Enter y espacio. `src/components/StashView/SaveStashDialog.test.tsx`, “starts filled with new files included, and Enter saves”, prueba Enter; `StashView.test.tsx`, “offers the stash writes on the row and in the inspector, operable by keyboard”, prueba Enter para abrir el descarte. | PASS | no |
| C5 | Guardar abre un diálogo con mensaje rellenado y “incluir archivos nuevos” marcado, y Enter guarda. | `src/components/StashView/StashActions.test.tsx`, “opens with the message filled and new files included, and Enter saves”: verifica el valor del mensaje, `checked === true` y que `saveStash` recibe `"main wip"` con `include_untracked: true`. También `SaveStashDialog.test.tsx`, “starts filled with new files included, and Enter saves”, comprueba el diálogo y `onSave("feature", true)`. | PASS | no |
| C6 | Un rechazo de aplicar o aplicar y quitar ofrece crear una rama desde el stash, y avisa si antes se guardarán los cambios locales. | `src/state/stashWrites.test.tsx`, “offers a branch when apply is refused” y “offers a branch with the pop origin when pop is refused”: comprueba la oferta tras cada rechazo. `src/components/StashView/StashActions.test.tsx`, pruebas “warns that local changes are saved first…” y “warns that local changes may be saved first…”: comprueba los avisos; “creates the branch keeping the origin of a refused pop” comprueba creación con origen `Pop`. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 117 archivos y 1130 pruebas pasaron. |
| `npm run lint` | 0 | PASS; ESLint terminó con `--max-warnings=0`. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | El paquete indica que el perfil completo terminó con código 0. |

### Hallazgos

- **Bloqueante — C1.** Evidencia: `src/components/StashView/StashSection.tsx:152` pasa `showSave={false}` a las acciones de cada fila. La prueba de la lista solo verifica que guardar aparece una vez en la sección, no en la fila, mientras la aceptación pide que la fila ofrezca guardar. Impacto: desde una fila no se puede iniciar el guardado como stash. **Siguiente acción: el Constructor debe ofrecer guardar en la fila y ajustar la prueba para comprobarlo.**

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No se ejecutaron comandos; las suites se registran según las salidas adjuntas del runner.
- No queda ningún punto de aceptación sin salida adjunta que proponga un gate adicional.

C1: FAIL  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS  
C6: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"FAIL","criterios":[{"id":"C1","resultado":"FAIL","responsable":"constructor","evidencia":"src/components/StashView/StashSection.tsx:152: cada fila monta StashActions con showSave={false}; la prueba de StashView.test.tsx solo comprueba que guardar aparece una vez en la sección, no en la fila.","accion":"Ofrecer guardar en la fila del stash y ajustar la prueba para comprobar la acción en esa fila."},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “asks before discarding…” y “discards after confirming…”: verifican mensaje, SHA y foco devuelto al botón de descarte.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “stops offering undo once the object cannot be recovered”, y src/state/stashWrites.test.tsx, “withdraws the undo when the object is gone”: verifican que desaparece la oferta de deshacer.","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “exist in Spanish and English alike” y “operates apply and pop from the keyboard”; SaveStashDialog.test.tsx y StashView.test.tsx comprueban acciones con Enter.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, “opens with the message filled and new files included, and Enter saves”, y SaveStashDialog.test.tsx, “starts filled with new files included, and Enter saves”: verifican mensaje, casilla marcada y guardado con Enter.","accion":"ninguno"},{"id":"C6","resultado":"PASS","responsable":"ninguno","evidencia":"src/state/stashWrites.test.tsx comprueba ofertas tras rechazo de apply y pop; src/components/StashView/StashActions.test.tsx comprueba los avisos y creación de rama tras rechazo de pop.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C1","bloqueante":true,"responsable":"constructor","detalle":"src/components/StashView/StashSection.tsx:152 desactiva guardar en cada fila mediante showSave={false}; la aceptación requiere que la fila ofrezca guardar. Siguiente acción: el Constructor debe ofrecer guardar en la fila y ajustar la prueba para comprobarlo."}]}
```
