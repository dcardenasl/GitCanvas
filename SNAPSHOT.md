# GitCanvas: Snapshot

> Actualizado: 2026-12-02 · Lo escribe `cerrar-sesion`; lo lee `abrir-sesion` y `./dcl hoy`.
> Mantenerlo corto: esto no es un registro, es la forma de retomar en frío.

## Dónde quedé

v0.9.0 sigue publicada; v0.10 no está completa. MV-20-2 (`57bd44f`) y MV-20-3 (`4de0991`) están integradas en `dev`, con informes QA PASS en sus tareas, pero ambos QA fueron Claude aunque la autorización vigente pide Codex y `dcl agente` por etapas. La QA reportó 1.689.142 tokens acumulados; la telemetría del Constructor es desconocida. El Director recomienda pausar; su invocación DCL más reciente quedó `fallido` por configuración local de Codex no confiable, por lo que la recomendación no quedó como veredicto válido del runner. Hoy el worktree registrado es `tarea/MV-20-5c`, limpio en `fa93c7a`. El kit y los archivos locales de Codex se sincronizaron desde DCL OS `18b84e7`.

## Próximo paso

Resolver el presupuesto y la ruta de QA de MV-20-5c. El orquestador todavía ofrece construir desde la fase local `pendiente` pese a la entrega `fa93c7a`.

## Bloqueos

El preflight real `dcl agente --rol qa --herramienta codex --tarea MV-20-3` rechazó la combinación con `QA debe usar otro proveedor que el Constructor (ambos codex)`, sin iniciar agente. El Director había indicado detenerse ante ese rechazo. El presupuesto QA autorizado era 200.000 tokens iniciales y el consumo observado fue 1.689.142; Constructor sigue `null`. No se autorizaron presupuesto adicional ni ciclos extra. El plan específico exige cierre agregado MV-20; TASKS subdivide MV-20 en MV-20-2 a MV-20-5.

## Decisiones pendientes de David

- ¿Autorizas abrir en DCL OS una tarea para admitir QA Codex independiente después de Constructor Codex? Recomendación: sí, preservando separación de contexto; no cambiar a Claude ni alterar el runner por fuera del proceso.
- ¿Ratificas los PASS técnicos de MV-20-2/3 pese al proveedor distinto? Recomendación: conservar los commits y no reconocer conformidad operativa hasta QA Codex o una excepción expresa.

## Verificado y no verificado

- Verificado el 2026-12-02: `kit-sync` al día y `sync --herramienta codex --check` con 22 elementos OK. En un clon local, la CLI real con agentes simulados detectó conflicto, mostró el diff, rechazó el SHA obsoleto e integró el SHA revisado con una sola ejecución de QA.
- `qa-paquete MV-20-5c` preparó C1–C5 sobre `fa93c7a` sin lanzar sesiones. La prueba local heredada de intentos da un fallo y tres errores antes y después del sync al exigir eventos 4–6. El schema admite hasta 3.
- Verificado el 2026-12-01: `python3 .dcl/dcl.py doc-check` → `doc-check: todo en orden`; `dev` contiene `57bd44f` y `4de0991`; `git status -sb` muestra `dev` por delante de `origin/dev` y cuatro artefactos sin seguimiento preservados. Worktree limpio `tarea/MV-20-4`; resultado `1bb3e7b858f6f909` → `fallido`, categoría `interrumpido`, sin cambios de código.
- Verificado en resultados DCL: MV-20-2 PASS, Constructor Codex y QA Claude; tokens QA input 22, cache 912337, output 12562, total 924921. MV-20-3 PASS, Constructor Codex y QA Claude; input 20, cache 753320, output 10881, total 764221. Los informes QA y commits están en `dev`. El preflight Codex/Codex devolvió el rechazo de proveedor esperado antes de lanzar agente.
- No verificado: conciliación de tokens del Constructor; QA final independiente con Codex; matriz agregada MV20-T1–T6/MV19-T1–T6; ejecución completa de v0.10; decisión formal del Director de esta sesión (su runner marcó `fallido` por configuración de proyecto no confiable); suites finales de versión.
- Sesión DCL: `d09409671654288e`, rol `director-estrategico`, tarea `-`. No se inició etapa declarada.

## Comandos para retomar

```bash
git branch --show-current
git log --oneline -5
git status -sb
python3 .dcl/dcl.py doc-check
/Users/davidcardenas/Developer/dcl-os/dcl worktree listar --cwd /Users/davidcardenas/Developer/Tauri/GitCanvas
```
