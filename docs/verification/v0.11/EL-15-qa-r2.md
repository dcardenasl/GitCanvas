## Veredicto: PASS

**Tarea:** EL-15  
**Revisión:** 2  
**Baseline revisado:** `bbe869c50f1d60a8ca4c240ddac97690ce0fb7c8..e9edd665ab0ea13f4788f66ed3cc86c7fea100d5`  
**Alcance:** Acciones de stash en menús de tres puntos, inspector, avisos compactos y regla de diseño.

### Contexto recibido

- Plan y aceptación: EL-15, según el paquete entregado.
- Diff y baseline: diff adjunto para EL-15; baseline indicado arriba y commit revisado `e9edd665ab0ea13f4788f66ed3cc86c7fea100d5`.
- Contexto adicional del entorno QA: revisión correctiva. El hallazgo previo H1 sobre C4 queda resuelto: el diff ahora usa `flex-wrap: nowrap` y la prueba comprueba esa regla.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Cada fila tiene un solo botón de tres puntos; el menú ofrece aplicar, aplicar y quitar y descartar en grupo aparte, también abre con clic derecho y Shift+F10; descartar confirma y devuelve el foco. | `src/components/StashView/StashView.test.tsx`, prueba de inventario: comprueba que la fila tiene dos botones en total (selección y menú), que no expone botones de texto para las acciones y que el menú contiene Aplicar, Aplicar y quitar y Descartar. `src/components/StashView/StashActions.test.tsx`, pruebas de apertura con clic derecho y Shift+F10: comprueban que aparece el menú y que Shift+F10 muestra tres elementos; prueba de descarte: abre el diálogo y comprueba el mensaje y SHA. `src/components/StashView/StashActions.tsx`: `close` devuelve el foco al trigger conectado después de cerrar el diálogo. `npm test` código 0. | PASS | no |
| C2 | La cabecera de la sección tiene un botón de tres puntos cuyo menú permite guardar cambios como stash. | `src/components/StashView/StashActions.test.tsx`, prueba “offers only save without a stash”: comprueba que el menú contiene “Guardar cambios como stash”. `src/components/StashView/StashView.test.tsx`, prueba de inventario: abre el menú de cabecera y comprueba su único elemento. `npm test` código 0. | PASS | no |
| C3 | El inspector tiene un botón de tres puntos junto a cerrar, con guardar, aplicar, aplicar y quitar y descartar, y no se rotula como solo lectura. | `src/components/StashView/StashView.test.tsx`, prueba de inventario: comprueba que “Solo lectura” no aparece, que el botón de menú precede a Cerrar stash y que el menú contiene las cuatro acciones. `src/components/StashView/StashActions.test.tsx`, prueba “offers save, apply, pop and discard in the inspector”: comprueba los cuatro elementos. `npm test` código 0. | PASS | no |
| C4 | El resultado, deshacer, crear rama y cerrar aviso aparecen en una línea compacta sin botones de bloque. | `src/components/StashView/StashActions.test.tsx`, prueba “shows the result and the undo on one compact line without block buttons”: comprueba que la línea de estado no contiene `.button`, que `.stash-actions__status` usa `flex-wrap: nowrap` y que `.stash-actions__text` usa `white-space: nowrap`. `src/components/StashView/StashActions.tsx` aplica la clase de enlace compacta a crear rama, deshacer y cerrar aviso. `npm test` código 0. | PASS | no |
| C5 | `DESIGN.md` establece que las acciones de un elemento de lista van en su menú de tres puntos. | `DESIGN.md` incorpora esa regla; la salida adjunta de `grep -qi "three-dot" DESIGN.md` indica código 0. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 119 archivos de prueba y 1161 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `npm run typecheck` | 0 | PASS. |
| `grep -qi "three-dot" DESIGN.md` | 0 | PASS; sin salida. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | El runner informa que el perfil completo terminó con código 0; no se adjunta un resumen adicional de salida. |

### Hallazgos

- H1, C4, resuelto: el CSS establece `flex-wrap: nowrap` y la prueba comprueba esa regla, además de `white-space: nowrap` y la ausencia de botones `.button` en la línea de estado.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; registré las salidas adjuntas por el runner. No quedan puntos de aceptación sin verificar que requieran un gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS  
C5: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashView.test.tsx, prueba de inventario: comprueba los dos botones de fila, ausencia de botones de acción y los tres elementos del menú; src/components/StashView/StashActions.test.tsx comprueba apertura con clic derecho y Shift+F10, confirmación; StashActions.tsx devuelve el foco al trigger. npm test, código 0.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, prueba “offers only save without a stash”, comprueba el elemento Guardar cambios como stash; StashView.test.tsx comprueba el menú de cabecera. npm test, código 0.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashView.test.tsx comprueba que no aparece Solo lectura, el orden junto a Cerrar stash y las cuatro acciones del menú; StashActions.test.tsx comprueba los cuatro elementos del menú del inspector. npm test, código 0.","accion":"ninguno"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx, prueba “shows the result and the undo on one compact line without block buttons”, comprueba ausencia de .button, flex-wrap: nowrap y white-space: nowrap; StashActions.tsx usa la clase de enlace compacta para crear rama, deshacer y cerrar aviso. npm test, código 0.","accion":"ninguno"},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"DESIGN.md incorpora la regla del menú three-dot; grep -qi \"three-dot\" DESIGN.md, código 0.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C4","bloqueante":true,"responsable":"constructor","detalle":"Resuelto: el CSS ahora establece flex-wrap: nowrap y la prueba comprueba esa regla, además del texto sin wrapping y la ausencia de botones de bloque.","estado":"resuelto"}]}
```
