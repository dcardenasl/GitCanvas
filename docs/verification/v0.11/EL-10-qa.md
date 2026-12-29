# Informe de QA de tarea

## Veredicto: PASS

**Tarea:** EL-10  
**Revisión:** 1  
**Baseline revisado:** `a9ce74019a6e842df0262ada3bde04860250c94c..adedba02d4c45c53da9e30a4a95f46c00aee7678`  
**Alcance:** Interfaz para crear, renombrar y eliminar ramas, y guardar cambios al cambiar desde un checkout bloqueado.

### Contexto recibido

- Plan y aceptación: EL-10, plan `docs/plan/2026-12-16-v0.11-implementacion.md`.
- Diff y baseline: diff incluido en el paquete; baseline asignado por el ciclo DCL y SHA revisado `adedba02d4c45c53da9e30a4a95f46c00aee7678`.
- Contexto adicional del entorno QA: ninguno.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | Se puede crear una rama desde el commit seleccionado o HEAD, con casilla opcional para cambiar. | `src/components/Sidebar/BranchActions.test.tsx`, prueba “branches from the selected commit and can switch to the new branch”: aserción `expect(mocks.createBranch).toHaveBeenCalledWith("/tmp/repo", { name: "feature", from: COMMIT, checkout: true })`. Prueba “branches from HEAD without switching when no commit is selected”: aserción equivalente con `from: null` y `checkout: false`. `src/components/CommitTable/CommitTable.test.tsx`, prueba “opens the new-branch dialog from the commit under the pointer”: verifica que el diálogo se abre desde el commit de la fila y que se selecciona ese commit. |
| C2 | Renombrar y eliminar muestran sus rechazos y la confirmación con conteo y SHA de la punta. | `src/components/Sidebar/BranchActions.test.tsx`, prueba “shows the backend's rejection”: aserción del alerta con `name taken`. Prueba “shows why the current branch cannot be deleted and offers no confirmation”: aserción del alerta con `it is the current branch` y del botón deshabilitado. Prueba “confirms with the count and the tip, deletes, and offers undo”: aserciones del SHA `TIP`, del texto con `3 commits` y de la llamada a `deleteBranch` con la punta y confirmación. |
| C3 | El checkout bloqueado ofrece guardar y cambiar con mensaje editable y los no rastreados incluidos por defecto. | `src/components/Sidebar/BranchActions.test.tsx`, prueba “proposes an editable message and includes untracked files by default”: aserciones del valor inicial del mensaje, la casilla marcada y la llamada a `saveAndSwitch` con el mensaje editado e `include_untracked: true`. |
| C4 | Todas las cadenas existen en español e inglés y las acciones se operan con teclado. | `src/components/Sidebar/BranchActions.test.tsx`, prueba “has every branch string in english too”: verifica etiquetas inglesas del diálogo de creación. Las pruebas de creación, renombrado y guardar y cambiar verifican el envío con Enter; “closes with Escape without creating anything” verifica Escape. `src/i18n/locales/es/refs.json` y `src/i18n/locales/en/refs.json` contienen las cadenas de ramas usadas por `BranchActions.tsx`; los controles se implementan como formularios, botones, radios y casillas nativos. |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | PASS; 115 archivos de prueba y 1125 pruebas aprobados. |
| `npm run lint` | 0 | PASS. |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo del runner: código de salida 0. |

### Hallazgos

- Ninguno.

## Observaciones no bloqueantes

- Ninguna.

## Límites y gates pendientes

- No se ejecutaron comandos en esta revisión; se registran las salidas adjuntas por el runner.
- No quedan puntos de aceptación sin verificar. No se propone ningún gate `Vxx-VERIFY`.

C1: PASS  
C2: PASS  
C3: PASS  
C4: PASS

```json
{"dcl":"qa/1","veredicto":"PASS","criterios":[{"id":"C1","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/Sidebar/BranchActions.test.tsx, pruebas “branches from the selected commit and can switch to the new branch” y “branches from HEAD without switching when no commit is selected”: aserciones de createBranch con from y checkout esperados; src/components/CommitTable/CommitTable.test.tsx, prueba “opens the new-branch dialog from the commit under the pointer”: verifica el origen del diálogo.","accion":"ninguna"},{"id":"C2","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/Sidebar/BranchActions.test.tsx, pruebas “shows the backend's rejection”, “shows why the current branch cannot be deleted and offers no confirmation” y “confirms with the count and the tip, deletes, and offers undo”: verifican rechazos, conteo, SHA y solicitud de eliminación.","accion":"ninguna"},{"id":"C3","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/Sidebar/BranchActions.test.tsx, prueba “proposes an editable message and includes untracked files by default”: verifica mensaje editable, casilla marcada y llamada con include_untracked: true.","accion":"ninguna"},{"id":"C4","resultado":"PASS","responsable":"ninguno","evidencia":"src/components/Sidebar/BranchActions.test.tsx, prueba “has every branch string in english too” y pruebas de envío con Enter y cierre con Escape; src/i18n/locales/es/refs.json y src/i18n/locales/en/refs.json contienen las cadenas usadas por BranchActions.tsx.","accion":"ninguna"}],"hallazgos":[]}
```
