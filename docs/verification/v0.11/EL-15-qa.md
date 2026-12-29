## Veredicto: FAIL

**Tarea:** EL-15  
**Revisión:** 1  
**Baseline revisado:** `bbe869c50f1d60a8ca4c240ddac97690ce0fb7c8..07f465d822b4a4671e8f20415e9efdd4a7432d1e`  
**Alcance:** Acciones de stash en menús de tres puntos, inspector, avisos compactos y regla de diseño.

### Contexto recibido

- Plan y aceptación: EL-15; criterios C1–C5 del paquete.
- Diff y baseline: diff entregado para `07f465d822b4a4671e8f20415e9efdd4a7432d1e`; baseline inicial `bbe869c50f1d60a8ca4c240ddac97690ce0fb7c8`.
- Contexto adicional del entorno QA: paquete limpio del runner. No ejecuté comandos.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Cada fila tiene un botón de tres puntos y ofrece aplicar, aplicar y quitar y descartar en grupo aparte; admite clic derecho y Shift+F10; descartar confirma y devuelve el foco. | `src/components/StashView/StashActions.test.tsx`, prueba “has a single three-dot button whose menu offers apply, pop and, apart, discard”: comprueba un botón, los tres `menuitem` y un `separator`. Prueba “opens the same menu with a right click and with Shift+F10”: comprueba que ambos gestos abren el menú. Pruebas “asks before discarding…” y “discards the stash after confirmation”: comprueban el flujo de confirmación. En `StashActions.tsx`, `close` programa el foco de vuelta al `trigger` después de cerrar el diálogo. `npm test` pasó según la salida adjunta. | PASS | no |
| C2 | La cabecera tiene un botón de tres puntos cuyo menú ofrece guardar cambios como stash. | `src/components/StashView/StashActions.test.tsx`, prueba “offers only save without a stash”: comprueba que el menú de la variante `header` contiene “Guardar cambios como stash”. `src/components/StashView/StashSection.tsx` monta `StashActions` con `variant="header"`. `npm test` pasó según la salida adjunta. | PASS | no |
| C3 | El inspector tiene tres puntos junto a cerrar, con guardar, aplicar, aplicar y quitar y descartar, y ya no se rotula como solo lectura. | `src/components/StashView/StashView.test.tsx`, prueba de inventario que abre el inspector: comprueba que no aparece “Solo lectura”, que los tres puntos preceden a “Cerrar stash” y que el menú contiene las cuatro acciones. `src/components/StashView/StashDetailPanel.tsx` coloca `StashActions` junto al botón de cerrar y elimina la etiqueta de solo lectura. `npm test` pasó según la salida adjunta. | PASS | no |
| C4 | Resultado, deshacer, crear rama y cerrar aviso aparecen en una línea compacta, sin botones de bloque. | `src/components/StashView/StashView.css:66`: `.stash-actions__status` establece `flex-wrap: wrap`, lo que permite que el contenido pase a varias líneas y contradice el requisito de una línea. La prueba “shows the result and the undo on one compact line without block buttons” comprueba la clase del contenedor, que no tenga `.button` y que muestre resultado, deshacer y cerrar aviso; no comprueba que el contenido permanezca en una línea. `npm test` pasó según la salida adjunta. | FAIL | sí |
| C5 | `DESIGN.md` recoge que las acciones sobre un elemento de lista van en su menú de tres puntos. | `DESIGN.md` incorpora la regla “Actions on a list item live in that item's three-dot menu”. La salida adjunta registra `grep -qi "three-dot" DESIGN.md` con código 0. | PASS | no |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 119 archivos de prueba y 1161 pruebas pasaron. |
| `npm run lint` | 0 | PASS. |
| `npm run typecheck` | 0 | PASS. |
| `grep -qi "three-dot" DESIGN.md` | 0 | PASS; sin salida. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo de integración: PASS, según el código de salida adjunto. |

### Hallazgos

- **Bloqueante, C4.** Evidencia: `src/components/StashView/StashView.css:66` permite que la línea de estado se envuelva mediante `flex-wrap: wrap`. Impacto: los avisos y acciones pueden ocupar varias líneas, contra el requisito de una línea compacta. **Siguiente acción: el Constructor** debe ajustar el layout para cumplir el requisito y hacer que la prueba compruebe que el contenido no se envuelve.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No ejecuté comandos; registré las salidas adjuntas por el runner. No hay puntos de aceptación no verificados que requieran un gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: FAIL  
C5: PASS

```dcl.qa/1
{"dcl":"qa/1","veredicto":"FAIL","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx: pruebas de menú único, clic derecho/Shift+F10 y confirmación; src/components/StashView/StashActions.tsx devuelve el foco al trigger al cerrar el diálogo; npm test código 0.","accion":"ninguno"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashActions.test.tsx: la prueba “offers only save without a stash” comprueba que el menú header contiene “Guardar cambios como stash”; npm test código 0.","accion":"ninguno"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/StashView/StashView.test.tsx: la prueba del inspector comprueba ausencia de “Solo lectura”, orden junto a cerrar y las cuatro acciones del menú; npm test código 0.","accion":"ninguno"},{"id":"C4","resultado":"FAIL","responsable":"constructor","evidencia":"src/components/StashView/StashView.css:66 establece flex-wrap: wrap, permitiendo varias líneas; la prueba de estado no comprueba que el contenido quede en una sola línea.","accion":"Ajustar el layout para cumplir una sola línea compacta y añadir una aserción que lo verifique."},{"id":"C5","resultado":"PASS","responsable":"ninguno","evidencia":"DESIGN.md incorpora la regla del menú three-dot; grep -qi \"three-dot\" DESIGN.md código 0.","accion":"ninguno"}],"hallazgos":[{"id":"H1","criterio":"C4","bloqueante":true,"responsable":"constructor","detalle":"src/components/StashView/StashView.css:66 permite wrapping y la prueba no verifica el requisito de una sola línea; ajustar layout y aserción."}]}
```
