## Veredicto: PARTIAL

**Tarea:** MV-14  
**Revisión:** 3  
**Baseline revisado:** `f95614a5876e28f88099c11bc819b5e62911aff2..4ba5f59c0251897dfaaeb2bb92d0a1f899a5bdae`  
**Alcance:** Diff completo de MV-14 sobre `f95614a`, incluidos `e272696` y los cambios posteriores, contra los casos 34–38, 48 y 59, el presupuesto MV-D33 y la regresión de «Archivo completo».

### Contexto recibido

- Plan y aceptación: resumen DCL de MV-14, casos 34–38, 48 y 59, presupuesto MV-D33 y requisitos de revisión incluidos en el paquete.
- Diff y baseline: rama `tarea/MV-14`, desde `f95614a` hasta HEAD `4ba5f59`; el diff incluye los cambios de `e272696` y los commits posteriores.
- Contexto adicional del entorno QA: árbol limpio al inicio. No se adjuntaron salidas; ejecuté los comandos del paquete en este entorno. No edité archivos.

### Criterios de aceptación

| Criterio | Evidencia directa | Resultado |
|---|---|---|
| 34: vista previa disponible para `README.MD` y `notas.Markdown` | `npm test` pasó. Los tests parametrizados de `FileDiffView` para ambas extensiones están incluidos en la suite ejecutada. | PASS |
| 35: vista previa no disponible para `readme.mdx`, `md.txt` ni archivos binarios | `npm test` pasó. Los tres casos negativos parametrizados de `FileDiffView` están incluidos en la suite ejecutada. | PASS |
| 36: `Anterior`/`Guardada` y `Código`/`Render` funcionan independientemente en ambos lados | `npm test` pasó. El test de commit renombrado alterna ambos lados y formatos, y comprueba el contenido de cada lado en modo Código y Render. | PASS |
| 37: archivos añadidos y borrados exponen solo el lado existente | `npm test` pasó. Los tests específicos de archivos añadidos y borrados comprueban la presencia del selector del lado existente y la ausencia del otro. | PASS |
| 38: el lado anterior usa el primer padre y `previous_path` en renombres | `npm test` pasó. El test comprueba que la lectura anterior solicita el primer padre y `README.md`, la ruta previa al renombre. | PASS |
| 48: archivo mayor de 2 MiB muestra aviso; tras expandir a 5 MiB sigue en Código, con aviso y Render deshabilitado | `npm test` pasó. El test de expansión comprueba el aviso antes y después de cargar los 5 MiB y que Render continúa deshabilitado. La condición de aviso contempla tanto `omitted === "TooLarge"` como el tamaño superior a 2 MiB. | PASS |
| 59 / MV-D33: fixture patológico próximo a 2 MiB; parseo y render en build de producción ≤500 ms en máquina de referencia, o reducción del límite documentado | `npm test` pasó e incluye un fixture de 2.097.151 bytes con aserción de render ≤500 ms en Vitest. `TASKS.md` declara 9,75 ms en SSR de producción y registra fixture, build y equipo. No encontré en el diff un script o comando que permita reproducir esa medición SSR desde el repositorio ni ejecuté esa medición en esta revisión. | NO VERIFICADO |
| Control de regresión: «Archivo completo» de un archivo modificado lee `commit.id` | `npm test` pasó. La aserción de `FileDiffView` verifica `commit_id: COMMIT.id`; el código mantiene separado ese identificador del padre usado para la vista previa anterior. | PASS |
| Baseline del informe QA r2 identifica el diff hasta `e272696` | Inspección del informe r2 en el diff: declara `f95614a..e272696`, coincidente con el alcance de esa revisión previa. | PASS |

## Suites

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `command /Users/davidcardenas/.cargo/bin/cargo fmt --all --check` | 0 | Finalizó sin salida ni errores. |
| `command /Users/davidcardenas/.cargo/bin/cargo clippy --workspace --all-targets -- -D warnings` | 0 | Finalizó sin advertencias ni errores. |
| `command /Users/davidcardenas/.cargo/bin/cargo test --workspace` | 101 | Fallaron 27 pruebas de `gitcanvas-core`; 114 pasaron y 1 quedó ignorada en ese crate. Las pruebas fallidas reportaron `PermissionDenied (Operation not permitted)` al crear o usar recursos temporales. |
| `command npm run typecheck` | 0 | `tsc --noEmit` finalizó sin errores. |
| `command npm run lint` | 0 | `eslint . --max-warnings=0` finalizó sin errores ni avisos. |
| `command npm run format:check` | 0 | Prettier informó que todos los archivos coinciden con el formato. |
| `command npm test` | 0 | 109/109 archivos y 1.027/1.027 tests pasaron. Incluye las pruebas de criterios 34–38, 48 y el fixture patológico medido en Vitest. |
| `command npm run build` | 0 | `tsc` y build de producción Vite finalizaron correctamente; Vite mostró un aviso de chunk mayor de 500 kB. |
| `python3 .dcl/dcl.py doc-check` | 0 | `doc-check: todo en orden`. |

### Hallazgos

- **Medio — criterio 59 / MV-D33 sin medición SSR reproducible verificada.**
  - Evidencia: el test medido de `Markdown.test.tsx` ejercita 2.097.151 bytes y pasa el límite de 500 ms en Vitest. `TASKS.md` registra una medición SSR de 9,75 ms, además del equipo y el fixture, pero no identifiqué un script o comando en el diff que permita repetir esa medición desde el repositorio. La suite ejecutada no la reproduce.
  - Impacto: queda evidencia del presupuesto en Vitest, pero el criterio exige verificar parseo y render en build de producción en la máquina de referencia. No puedo confirmar ese requisito con una medición ejecutada o reproducible en esta revisión.
  - Siguiente acción: añadir o documentar el procedimiento ejecutable que reconstruye el build SSR y cronometra el fixture; luego registrar su salida verificable o ajustar el límite si excede 500 ms.

- **Entorno — `cargo test --workspace` no terminó correctamente.**
  - Evidencia: código 101, con errores `PermissionDenied (Operation not permitted)` en pruebas de `gitcanvas-core` que usan recursos temporales.
  - Impacto: el perfil completo de Rust queda sin validar en este entorno. Los errores observados apuntan a restricciones de permisos, pero no permiten declarar la suite aprobada.
  - Siguiente acción: volver a ejecutar el comando en un entorno donde esas pruebas puedan crear y usar sus recursos temporales.

### Límites y gates pendientes

- **Criterio 59 / MV-D33:** no ejecuté una medición SSR de producción reproducible. Gate propuesto: `V010-VERIFY: reproducir parse+render de SafeMarkdown con el fixture patológico de 2.097.151 bytes en build SSR de producción; registrar máquina, comando y duración, cumplir <=500 ms o reducir el límite documentado conservando Código`.
- **Suite Rust:** `cargo test --workspace` falló por `PermissionDenied` en este entorno. Gate propuesto: `V010-VERIFY: repetir cargo test --workspace en un entorno con permisos para los recursos temporales de las pruebas y registrar el resultado`.
