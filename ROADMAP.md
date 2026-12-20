# ROADMAP — GitCanvas

> Fuente de verdad del **orden y alcance de las versiones**. Se modifica solo siguiendo el
> [protocolo del roadmap](docs/protocolo-roadmap.md) y cada cambio queda en el
> [registro de cambios de alcance](#registro-de-cambios-de-alcance). La ejecución vive en
> [`TASKS.md`](TASKS.md); el contrato técnico de cada versión, en `docs/plan/`.

| | |
|---|---|
| Estrategia aprobada | 2026-10-19, por David |
| Última revisión | 2026-12-20 (integración de remotos y primer push) |
| Próxima entrega | Parche correctivo de v0.10 antes de v0.11 |

Este documento planifica: las funcionalidades futuras no están implementadas por él.

## Prioridad y precedencia

Mejorar primero la lectura del gráfico y el panel izquierdo. Separar su evolución en
entregas funcionales, empezando por las líneas y colores de las ramas. La preparación
de archivos y creación de commits queda al final de la secuencia acordada.

Este roadmap sustituye la asignación anterior de commits a v0.4 y el orden de entrega
del plan de tres funcionalidades de 2026-10-08. Sus contratos de preparación/commit
siguen siendo referencia para esa futura entrega; no se descartan.
La especificación del panel de 2026-10-18 y sus acuerdos D01–D50 siguen vigentes:
se distribuyen entre versiones, sin cambiar su comportamiento por inferencia.

Las versiones son objetivos de planificación, sin fechas ni incrementos aplicados a
los manifiestos. Confirmar el número al preparar cada release. Registrar cambios de
alcance aquí y mantener TASKS.md como fuente de ejecución. Cada entrega debe quedar
útil y verificable por sí sola; no esperar al panel completo para publicar mejoras.

## Secuencia acordada

| Objetivo | Entrega | Estado | Alcance |
|---|---|---|---|
| v0.4 | Ramas visualmente claras | Publicada v0.4.0 | Continuidad, curvas, separación y cruces de líneas; colores estables por rama, coherentes entre panel y gráfico; paleta accesible en claro/oscuro; selección de color y principal visual. |
| v0.5 | Panel izquierdo, filtros y worktrees | Publicada v0.5.0 | Reconocimiento y navegación de worktrees del mismo repositorio; búsqueda, secciones plegables, carpetas por prefijos, contadores, menús; activar/desactivar ramas y tags; Solo esta, restablecer y deshacer; persistencia por repositorio e indicador de filtros durante el diff. |
| v0.6 | Historial por archivo | Publicada v0.6.0 | Entrada desde inspector/lista de archivos; commits que modificaron el archivo, diff y contenido histórico; seguimiento de renombrados cuando sea determinable, con límites explícitos. |
| v0.7 | Stash de solo lectura | Publicada v0.7.0 | Listar los stashes en una sección plegable del panel izquierdo (mensaje, rama base, fecha) y ver su diff y contenido sin aplicar, descartar ni crear. Sin escrituras Git. El nodo de stash en el gráfico queda reservado. |
| v0.8 | Vista de imágenes | Publicada v0.8.0 | Mostrar como imagen los archivos binarios de imagen en todos los visores de archivos (commit, historial por archivo, stash y cambios locales): formatos comunes, SVG sin ejecutar scripts, comparación anterior/guardada, dimensiones y tamaño. Solo lectura, con los presupuestos existentes. Los demás binarios siguen reportándose sin renderizar. |
| v0.9 | Contribuyentes y releases | Publicada v0.9.0 | Identidades con .mailmap, énfasis y navegación por autor; releases de GitHub en una lista compacta y su detalle central con notas y adjuntos, indicador del release estable más reciente, caché sin conexión, recuperación de acceso y descargas explícitas. Las etiquetas Git locales permanecen en Referencias. PR #24 fusionada el 2026-11-23; tag y GitHub Release v0.9.0 publicados. |
| v0.10 | Múltiples proveedores, vista previa Markdown y crear/conectar repositorios | Publicada v0.10.0 | Excepción aprobada de tres capacidades (ver registro). (A) Separar Git local de capacidades del proveedor; GitLab.com como primera ampliación para repositorios ya abiertos; una cuenta GitHub y una GitLab con credenciales y cachés aislados; releases, tags y descarga de adjuntos de solo lectura donde el API lo soporte. (B) Vista previa Markdown (`.md`/`.markdown`) en commits, historial por archivo, cambios locales y stash, con resaltado de sintaxis en bloques de código; sin HTML, imágenes ni recursos remotos; solo enlaces HTTPS absolutos con clic. (C) Crear y conectar repositorios: inicializar carpetas locales sin commit; crear remotos solo en GitHub (cuenta u organización, privado por defecto); conectar proyectos sin `origin`; primer push explícito. Fuera: GitLab self-managed, varias cuentas, clonar/crear/conectar en GitLab, Bitbucket y Azure DevOps. Planes en [docs/plan](docs/plan/2026-11-29-v0.10-implementacion.md) y [docs/plan](docs/plan/2026-12-09-v0.11-implementacion.md); ADR 0016, 0017 y 0019. |
| v0.10.2 | Integrar conexión y primer push en el proyecto abierto | Planificada | Parche objetivo previo a v0.11. [Plan y matriz](docs/plan/2026-12-20-v0.10.2-implementacion.md). |
| v0.11 | Escrituras locales seguras: stash y ramas locales | Planificada | Primero la base de escrituras que falta (registro de recuperación, identidad por SHA y rechazo ante cambios externos; el bloqueo por directorio Git común ya existe). Después stash completo: guardar todos los cambios, aplicar con simulación previa, aplicar y quitar, descartar con deshacer, y guardar y cambiar de rama. Luego crear, renombrar y eliminar ramas locales con protecciones y deshacer. Todo con libgit2, sin red. Plan en [docs/plan](docs/plan/2026-12-16-v0.11-implementacion.md); ADR 0020 y 0021. Ver [registro de alcance](#registro-de-cambios-de-alcance). |
| v0.12 | Tags, remotos, fetch y diferencias | Planificada | Crear tags; gestionar remotos (incluido reemplazar `origin`); fetch explícito; diferencias local/upstream. Antes de implementar, el plan de la versión define guardias y recuperación de cada operación. Ver [registro de alcance](#registro-de-cambios-de-alcance). |
| v0.13 | Preparar archivos y crear commits | Planificada | Preparar/retirar archivos completos, título/descripción, borradores por proyecto, hooks y firma, recuperación de errores y actualización del gráfico. |

## Última entrega publicada: v0.10 — proveedores, vista previa Markdown y crear/conectar repositorios

La versión v0.10.0 absorbe tres capacidades: GitLab.com junto a GitHub para releases, tags y
descargas (una cuenta por proveedor, credenciales y cachés aislados), vista previa Markdown con
resaltado de sintaxis en commits, historial, cambios locales y stash, y crear y conectar
repositorios (inicializar sin commit, crear en GitHub, conectar `origin`, primer push
explícito). Contrato y matriz: [plan v0.10](docs/plan/2026-11-29-v0.10-implementacion.md) y
[plan de crear y conectar](docs/plan/2026-12-09-v0.11-implementacion.md). Arquitectura:
[ADR 0016](docs/adr/0016-provider-capabilities-credentials-and-caches.md),
[ADR 0017](docs/adr/0017-safe-markdown-preview.md) y
[ADR 0019](docs/adr/0019-repository-creation-and-connection.md). La evidencia y los límites
están en [verificación v0.10](docs/verification/v0.10.md) y
[verificación de crear y conectar](docs/verification/v0.11.md); los gates `V010-VERIFY-*`
pendientes se publican aceptados con límite y siguen en `TASKS.md`. Se publicó el 2026-12-15:
[PR #25](https://github.com/dcardenasl/GitCanvas/pull/25) fusionada en `main` (`c1c8ac9`),
tag `v0.10.0` y [GitHub Release](https://github.com/dcardenasl/GitCanvas/releases/tag/v0.10.0)
con instaladores para Windows, macOS y Linux. El E2E nativo corrió en CI en las tres
plataformas.

El tag v0.10.1 se publicó sobre `c1b00e0` (PR #29). La [revisión posterior](docs/verification/v0.10.1.md) detectó que los controles del proyecto abierto siguen sin acceso desde la aplicación. Sigue el parche correctivo y después v0.11. Evidencia
anterior: [v0.9](docs/verification/v0.9.md), [plan v0.9](docs/plan/2026-11-16-v0.9-implementacion.md)
y [ADR 0015](docs/adr/0015-release-inspection-view.md).

## Entrega de referencia: v0.4 (plan histórico)

### Resultado esperado

Poder seguir una rama hasta sus bifurcaciones y uniones, reconocer su color en el
panel y en el gráfico, y conservar esa identidad entre páginas y reinicios. La
principal visual organiza la lectura; elegirla nunca ejecuta checkout.

### Orden de implementación

1. **GRF-1 — Contrato y casos de referencia.** Documentar la separación entre
   geometría, identidad de referencia y color; revisar fixtures y definir evidencia
   visual con ramas divergentes, merges cercanos, referencias compartiendo tip,
   octopus, HEAD detached y muchas ramas. Elegir el diseño técnico antes de cambiar
   la representación; conservar los acuerdos del panel.
2. **GRF-2 — Identidad cromática y persistencia.** Paleta nombrada adaptable a temas,
   preferencias por repositorio y principal visual. Local/upstream comparten color
   por relación configurada; al vincular colores personalizados prevalece el último
   elegido. Migrar/versionar preferencias sin perder workspace ni autorizar rutas.
3. **GRF-3 — Líneas del gráfico.** Mejorar trazado, continuidad, curvas, separación
   y cruces, manteniendo topología, un nodo por commit y layout reanudable. Cargar
   otra página no mueve ni recolorea lo ya mostrado.
4. **GRF-4 — Colores y controles integrados.** Aplicar identidad cromática a panel
   y gráfico; menú para elegir color/principal visual, teclado y señales adicionales
   al color. Historia compartida usa un solo tramo y prioridad determinista; la
   principal desaparecida tiene recuperación explícita. No presentar colores como
   propiedad histórica exclusiva de una rama.
5. **GRF-5 — Verificación de la entrega.** Casos Git anteriores, paginación de más
   de 500 commits, reinicio y cambio de pestaña, preferencias y upstream, ambos temas,
   inglés/español y ventana mínima 940×600. Pruebas adecuadas y recorridos nativos en
   macOS/Linux/Windows; registrar lo que siga sin verificarse.
6. **GRF-6 — Documentación y preparación de release.** Actualizar evidencia,
   documentación y CHANGELOG según comportamiento entregado. Aplicar el flujo de
   release del proyecto cuando corresponda y con las autorizaciones de ese flujo.

### Límites de v0.4

No incorpora filtros de alcance, contribuyentes, releases, historial por archivo ni
nuevas escrituras Git. La búsqueda, carpetas y organización completa del panel se
entregan en v0.5. Se permite añadir el control necesario para colores y principal
visual, sin adelantar el resto de funcionalidades por inferencia.

Los acuerdos cromáticos D11–D14, D37, D42, D46 y D49–D50 guían esta entrega. D37
se verifica con filtros reales cuando llegue v0.5; desde v0.4 la asignación debe ser
independiente del futuro alcance y de la posición del carril.

## Dependencias y criterios de versiones posteriores

- **v0.5:** filtrar el recorrido completo en Rust, con cursor/caché ligados al
  alcance. No filtrar solo filas cargadas. Distinguir inspección, visibilidad,
  checkout y énfasis. Mantener cambios locales accesibles con todo apagado; conservar
  detalle fuera del alcance con aviso. Referencias nuevas/reaparecidas y deshacer
  siguen los acuerdos de la especificación. Comprobar que filtrar no recolorea
  historia compartida. Migrar preferencias y mantener proyectos inactivos sin sondeo.
- **v0.6:** consulta explícita por archivo, con paginación y trabajo acotado. Puede
  encontrar commits fuera del alcance actual del gráfico; indicar contexto sin
  modificar silenciosamente filtros. Semántica de renombrados y merges concretada en
  [ADR 0008](docs/adr/0008-per-file-history.md) y el
  [plan técnico](docs/plan/2026-11-01-v0.6-implementacion.md), sin prometer seguimiento infalible.
- **v0.7 (stash de solo lectura):** consulta explícita de stashes en Rust, con
  límites y paginación, y sin tocar el gráfico. Los stashes se listan con su rama
  base y se abren en el visor de diff existente. Aplicar, descartar y crear quedan
  fuera: son escrituras que requieren guardias y recuperación antes de exponerse. El
  nodo de stash en el gráfico se reserva: el commit WIP tiene como padres la base y
  el índice guardado, con un tercero opcional para archivos no rastreados. Su futura
  representación debe respetar "un nodo por commit" y la reanudabilidad; v0.7 no
  incorpora estos objetos como raíces del gráfico. Las comparaciones acordadas y la
  lectura del reflog se concretan en el [plan v0.7](docs/plan/2026-11-08-v0.7-implementacion.md).
- **v0.8:** consulta explícita de los bytes de un archivo de imagen, por comando Rust
  con `runtime::read` y `with_repo`, acotada por los presupuestos del
  [ADR 0002](docs/adr/0002-local-file-safety-and-resource-budgets.md): el contenido
  grande se rechaza con metadatos, sin leerlo entero. El formato se decide por los bytes
  iniciales, nunca por la extensión. Formatos iniciales: PNG, JPEG, GIF, WebP, BMP e
  ICO; el SVG se muestra como imagen aislada (sin scripts ni recursos externos) y también
  como texto. Respeta orientación y fotogramas de GIF animado de forma acotada. La vista
  se integra en los cuatro lectores existentes sin duplicarlos: un archivo nuevo o
  borrado muestra una sola imagen, y uno modificado ofrece anterior y guardada, lado a
  lado y con deslizador. Los binarios que no son imagen siguen mostrando su estado actual.
  Accesible (texto alternativo con ruta, dimensiones y tamaño) y verificada en ambos temas
  e idiomas. Sin edición ni conversión de formatos.
- **v0.9:** catálogo completo/progresivo de autores independiente de páginas y
  filtros, sin fusionar personas por nombre. Atenuar conserva nodos/conexiones.
  Releases y tags comparten visibilidad; fuente GitHub identificada y caché separada.
  Consulta de notas no trae tags ni adjuntos. Traer tag y descargar archivo son
  acciones explícitas; destinos, progreso, cancelación y retorno tras autenticación
  conservan contexto. Aplicar las protecciones de escritura necesarias antes de
  incorporar fetch de tags, sin esperar a la entrega de commits.
- **v0.10:** interfaz por capacidades, sin exigir que todos los proveedores permitan
  lo mismo. Mantener Git local independiente de REST del proveedor. Reutilizar la
  frontera Rust/keychain; no mezclar cuentas, servidores o cachés. El diseño debe
  permitir extensiones, sin implementar todos los proveedores en esta versión.
  Depende de v0.9: fuente de releases, cliente REST acotado, caché, descargas, `fetch_tag`
  con cerrojo por directorio común y el lector de notas Markdown (ADR 0012, 0013 y 0015).
  Solo GitLab.com y una cuenta por proveedor; el token de cada proveedor solo se envía a
  su host. La vista previa Markdown depende de los cuatro lectores unificados en v0.7–v0.8
  y de sus presupuestos (ADR 0002); necesita leer el lado anterior de los cambios locales
  y reutiliza `react-markdown`/`remark-gfm` sin dependencias nuevas. MV-G1 resuelto: sin imágenes en la vista
  previa. MV-G2 resuelto: sin PAT GitLab en `pull`, `push` ni clonado. Contrato en el
  [plan v0.10](docs/plan/2026-11-29-v0.10-implementacion.md), ADR 0016 y 0017.
  Crear y conectar repositorios (antes v0.11, absorbido el 2026-12-15) reutiliza las cuentas y
  capacidades de esta versión: la creación remota depende de capacidades y permisos del
  proveedor, no reintenta ni duplica repositorios tras un fallo local y no ejecuta el primer
  push automáticamente (plan v0.11 y ADR 0019).
- **Parche v0.10.2 (objetivo):** completar ADR 0019 en la pestaña activa. Verificar desde la aplicación la conexión inicial y el primer push con seguimiento antes de v0.11.
- **v0.11:** definir guardias y recuperación de cada operación antes de exponerla.
  Respetar worktrees y operaciones concurrentes; borrar ramas o alterar remotos no
  se deduce de un clic de navegación. No incluir merge/rebase por inferencia.
  Orden interno: (1) base de escrituras, (2) stash, (3) ramas locales. Tags, remotos,
  fetch y diferencias local/upstream pasaron a v0.12 el 2026-12-16. El
  stash va primero porque es el consumidor de menor riesgo: no toca historia, remotos
  ni ramas, y cada operación es reversible. Contrato de stash:
  - **Vista previa:** el inspector de v0.7 es el paso previo a aplicar; la acción se
    ofrece desde él y desde la fila del panel.
  - **Aplicar:** simulación previa de la mezcla en memoria. Si hay conflictos, cambios
    locales que se pisarían o archivos no rastreados que colisionan, se rechaza sin
    tocar el disco. Nunca deja un árbol en conflicto: la app no resuelve conflictos
    hasta que exista su planificación específica. Aplica al worktree activo.
  - **Aplicar y quitar (pop):** quita el stash solo después de verificar que la
    aplicación terminó bien.
  - **Descartar:** confirmación que muestra el mensaje y el SHA; conserva el SHA para
    deshacer (reinsertarlo en el reflog) mientras la sesión o el objeto existan. Como
    el stash es compartido, avisa cuando otros worktrees lo ven.
  - **Guardar:** todos los cambios, con mensaje y opción de incluir no rastreados. Es
    el complemento de aplicar y permite "guardar y cambiar de rama" cuando el checkout
    rechaza por cambios locales. Guardar parcial (rutas, mantener índice) se agrupa con
    la preparación de v0.13.
  - Reutiliza la observación del reflog y el fingerprint de v0.7: tras cada escritura
    el listado se actualiza sin invalidar el gráfico.
- **v0.12:** reutilizar la lectura de estado y los controles del parche. Separar añadir un `origin` ausente de reemplazarlo explícitamente. Tras cambiar un remoto, refrescar destino y seguimiento e invalidar confirmaciones anteriores.
- **v0.13:** comprobar que el primer commit habilita el primer push sin ejecutarlo. Después, aplicar el contrato de commits del plan de 2026-10-08: Git del sistema,
  hooks/firma, índice completo, validación HEAD/índice, borradores y conciliación de
  resultados indeterminados. Exclusión de escrituras por directorio Git común antes
  de habilitar operaciones; adelantarla cuando una entrega anterior la requiera.
  Probar primer commit, renombrados, fallos de hooks/firma, cambios externos y pérdida
  de respuesta. Sin reintentos automáticos de escrituras.

## Worktrees — ampliación aprobada el 2026-10-19

Estado: decisión de producto aprobada; implementación pendiente. v0.4 sigue guardando
colores y principal visual por raíz canónica de worktree. La siguiente entrega cambiará
ese alcance de preferencias; no se presenta como comportamiento ya disponible.

### v0.5 — Reconocimiento y navegación

- Presentar los worktrees como espacios de trabajo de un mismo repositorio. Añadir
  sección **Worktrees** al panel con nombre, rama activa y ubicación. HEAD detached y
  ubicaciones ausentes tendrán estados explícitos.
- Marcar en las ramas **Abierta en…** cuando estén ocupadas por otro worktree.
  En ese caso, ofrecer **Abrir ese worktree** en lugar de intentar cambiar a la rama.
- Abrir cada worktree en su propia pestaña o activar la existente; mantener una
  agrupación visual por repositorio y distinguir el nombre del worktree. Cerrar una
  pestaña no cierra las demás ni elimina un worktree.
- Conservar un único nodo por commit en el gráfico y señalar las ramas abiertas en
  cada worktree. La relación entre worktrees no crea commits ni trayectorias nuevas.
- Compartir colores y principal visual entre los worktrees del mismo repositorio.
  Conservar selección, búsqueda, filtros, desplazamiento, HEAD, índice y cambios
  locales independientes; el contexto activo siempre identifica el worktree.
- Identificar la relación desde los metadatos Git y el directorio Git común canónico,
  nunca por nombre de carpeta o URL de remoto. Dos clones independientes del mismo
  remoto no comparten automáticamente identidad ni preferencias.
- El descubrimiento no autoriza rutas ni operaciones: abrir un worktree pasa por la
  validación y autorización existentes. No añadir sondeo periódico de worktrees
  inactivos ni recorrer carpetas arbitrarias para encontrarlos.

Antes de implementar, concretar la migración de las preferencias v0.4: conciliar
colores y principales distintos entre worktrees, preservar los datos anteriores y
hacer explícita cualquier elección necesaria. Las secuencias de edición actuales son
por raíz y no establecen un orden global entre worktrees. El cambio de alcance no
permite perder personalizaciones silenciosamente. Documentar la nueva decisión de
arquitectura y sus pruebas junto con la migración.

Aceptación: repositorio principal y varios worktrees vinculados; misma rama marcada
con su ubicación; HEAD detached; raíz ausente, bloqueada o eliminada externamente;
pestaña existente sin duplicación; clones independientes; reinicio y migración con
preferencias en conflicto; cambio de worktree sin mezclar archivos, HEAD ni navegación.
Las pruebas deben conservar los límites de caché y la observación del proyecto activo.

### Entrega posterior — Gestión

Sin versión asignada: crear worktrees desde ramas nuevas o existentes, detectar los
bloqueados o ausentes y permitir retirarlos con protección de cambios locales.
Planificar guardias, concurrencia por directorio Git común y recuperación antes de
exponer escrituras. Esta ampliación no adelanta creación ni eliminación a v0.5.

## Reserva de futuras funcionalidades

Sin versión ni implementación comprometida:

- Comparar dos commits o ramas.
- Blame por línea.
- Stash: aplicar, descartar y guardar todo están asignados a v0.11 (ver registro de
  alcance). Sin versión: guardar parcial (rutas, mantener índice), que se agrupa con la
  preparación de v0.13, y el nodo de stash en el gráfico (tras decidir su tratamiento
  en el layout; hoy solo existe el marcador sobre el commit base).
- Gestión de worktrees: creación y retirada; reconocimiento/navegación ya planificados para v0.5.
- Acceso a pull requests/merge requests según proveedor.
- Proveedores adicionales: Bitbucket, Azure DevOps y servidores propios (incluido GitLab
  self-managed); varias cuentas por proveedor.
- Merge, rebase, cherry-pick y resolución de conflictos: requieren planificación
  específica de seguridad y recuperación.
- Preparación por líneas y amend: posteriores al flujo de commits por archivos.

## Registro de cambios de alcance

### 2026-12-20 — Corrección de conexión y primer push antes de v0.11

David decidió adelantar un parche de la serie v0.10 para quien abre un proyecto sin
`origin` o sin seguimiento. El flujo anunciado quedó inaccesible en v0.10.0 y v0.10.1.
Se completa ahora el [ADR 0019](docs/adr/0019-repository-creation-and-connection.md)
sin mezclar red con las escrituras locales de v0.11 ni esperar a v0.12. Una confirmación
obsoleta podría publicar la rama equivocada. Se exige comprobar destino y rama al enviar
y verificar el recorrido desde la aplicación. Reemplazar remotos sigue en v0.12 y crear
commits en v0.13. Sin renumeración. v0.10.2 es el objetivo de planificación, sujeto al
flujo de release. David aprobó el [plan del parche](docs/plan/2026-12-20-v0.10.2-implementacion.md)
y el [ADR 0022](docs/adr/0022-remote-setup-and-push-confirmation.md) el 2026-12-20.

### 2026-12-17: patch v0.10.1 para rediseñar Nuevo repositorio antes de v0.11

Pregunta: la mejora `NR-UI-1` (rediseño UI/UX de «Nuevo repositorio») estaba pendiente de planificación. ¿Entra como parte de v0.11, se planifica aparte o sale antes como patch?

Decisión (David, 2026-12-17): **patch independiente `v0.10.1` antes de `v0.11`**, en **carril M**, sin renumerar `v0.11`–`v0.13` ni cambiar el contrato Rust/IPC del [ADR 0019](docs/adr/0019-repository-creation-and-connection.md).

- **Alcance.** Mover el botón «Nuevo repositorio» a la fila principal de acciones de Home (`app-shell__empty-actions`), abrir el diálogo sin ejecutar `git init` hasta confirmar, ofrecer elección explícita entre «Solo repositorio local» y «Local + publicar en GitHub», unificar «Otra organización…» dentro del selector de propietario y aplicar una hoja de estilos propia con jerarquía clara, teclado, EN/ES, claro/oscuro y 940×600.
- **Fuera de alcance.** GitLab u otros proveedores, edición de remotos existentes (v0.12), creación de commits (v0.13) y el menú «Abrir» de la barra superior.
- **Plan.** [docs/plan/2026-12-17-v0.10.1-implementacion.md](docs/plan/2026-12-17-v0.10.1-implementacion.md).
- **Cierre de release (2026-12-18):** cola `NR-UI-0`–`NR-UI-9` archivada en `ARCHIVES.md` y verificación en [v0.10.1](docs/verification/v0.10.1.md), lista para `chore: release v0.10.1` y PR `dev → main`.

### 2026-12-16: v0.11 se parte; tags, remotos y fetch pasan a v0.12 y los commits a v0.13

Pregunta: v0.11 reunía stash, ramas, tags, remotos, fetch y diferencias local/upstream, con
riesgos muy distintos. ¿Una sola entrega o partirla para publicar antes lo reversible?

Decisión (David, 2026-12-16, "Sí, partir"): **v0.11** = base de escrituras, stash completo y
ramas locales (crear, renombrar y eliminar con protecciones y deshacer). **v0.12** = tags,
gestión de remotos (incluido reemplazar `origin`), fetch explícito y diferencias
local/upstream. **v0.13** = preparar archivos y crear commits. Esta entrada reemplaza el
«No hay v0.13» del registro del 2026-12-15 para lo que queda por planificar.

- **Por qué.** Stash y ramas locales no tocan la red ni `origin` y cada operación se puede
  deshacer. Reemplazar `origin`, crear tags y hacer fetch afectan a lo que otros ven y merecen
  su propia verificación.
- **Motor y guardias.** Todo con libgit2; identidad de objeto por SHA, registro de recuperación
  local de los últimos 20 descartes y rechazo ante cambios externos. Sin red ni cuentas. Plan
  en [docs/plan](docs/plan/2026-12-16-v0.11-implementacion.md); ADR
  [0020](docs/adr/0020-recovery-records-and-object-identity.md) y
  [0021](docs/adr/0021-local-stash-and-branch-writes.md).
- **Fuera de v0.11.** Merge, rebase y resolución de conflictos; ramas remotas; publicar una
  rama nueva; guardar parcial (va con v0.13).

### 2026-12-15: v0.10 absorbe crear y conectar repositorios; se renumera la secuencia

Pregunta: v0.11 (crear y conectar repositorios) está integrada en `dev` y v0.10 aún no se publica.
¿Se publican dos releases seguidos o uno solo?

Decisión (David, 2026-12-15): **un solo release, v0.10.0**, que absorbe lo que introdujo v0.11
(inicializar, crear en GitHub, conectar `origin` y primer push). La secuencia pendiente se
corre un lugar: **v0.11 pasa a ser lo que era v0.12** (escrituras locales seguras: stash y
ramas) y **v0.12 lo que era v0.13** (preparar archivos y crear commits). No hay v0.13. El
resaltado de sintaxis de `14245ca` cuenta como parte de v0.10. Los planes y el ADR 0019
conservan su nombre de archivo («v0.11») por ser históricos; el plan lleva una nota al
respecto. Los gates de v0.10 que dependen de otras máquinas o servicios se publican aceptados
con límite y siguen abiertos en `TASKS.md`. Las entradas anteriores de este registro conservan
la numeración vigente cuando se escribieron.

### 2026-12-15: v0.10, el visor de Markdown no ofrece selector de lado

Pregunta: la verificación de v0.10 halló que la vista previa de Markdown en commits, historial
y cambios locales no ofrece el selector Anterior/Guardada que MV-D28 exigía. ¿Se restaura?

Decisión (David, 2026-12-15): **no**. La interfaz del visor se corrigió según su criterio en
`14245ca` (2026-12-08) y no quiere los botones Anterior ni Guardada. Se enmienda MV-D28 y los
casos 36 a 39 del [plan v0.10](docs/plan/2026-11-29-v0.10-implementacion.md): «Vista previa»
(por defecto) y «Archivo completo» sobre el lado guardado, y «Antes del borrado» para archivos
borrados. Stash conserva su selector de versión. El núcleo y el IPC siguen leyendo el lado
anterior. `14245ca` cuenta como código de v0.10. Verificación en
[docs/verification/v0.10.md](docs/verification/v0.10.md).

### 2026-12-09 — v0.11: crear solo en GitHub, init sin commit, un solo token

Pregunta: ¿qué entra en v0.11 y con qué límites, dado que los commits y la gestión de
remotos pertenecen a v0.13 y v0.12?

Decisión (David, entrevista del 2026-12-08 y 2026-12-09): **crear remotos solo en GitHub**,
en la cuenta personal o en una organización, con el token classic que la app ya guarda y sin
permisos nuevos; privado por defecto y remoto vacío. **Inicializar sin commit** y ofrecer el
primer push solo cuando haya commits. **Conectar solo si no hay `origin`**; reemplazarlo es
v0.12. La lista de organizaciones sale de `/user/repos` más entrada manual, porque
`/user/orgs` exige `read:org`. La verificación real se hace a mano en la cuenta y en CITTVM.
Plan en [docs/plan](docs/plan/2026-12-09-v0.11-implementacion.md) y
[ADR 0019](docs/adr/0019-repository-creation-and-connection.md).

### 2026-11-29 — v0.10: GitLab.com y vista previa Markdown en una sola versión

Pregunta: ¿qué entra en v0.10 y se puede añadir la vista previa Markdown de archivos, que no
figuraba en el roadmap, sin crear otra versión?

Decisión: **v0.10 agrupa dos capacidades, como excepción explícita al criterio de tamaño
del protocolo del roadmap** (aprobada por David). (A) Proveedores: GitLab.com para
repositorios ya abiertos, una cuenta GitHub y una GitLab, listado y detalle de releases,
tags y descarga de adjuntos donde el API lo soporte, solo lectura. (B) Vista previa Markdown
en commits, historial por archivo, cambios preparados/no preparados y stash, alternando
código fuente y render del lado seleccionado, con GFM, `remark-gfm` y `react-markdown`
existentes. La entrega acota el alcance original de v0.10 («cuentas/servidores») a GitLab.com
y una cuenta por proveedor.

- **Excepción de tamaño.** El criterio pide una capacidad principal por versión. Se aceptan
  dos porque son independientes y verificables por separado (partes A y B del plan, con
  casos propios), y porque comparten el renderer de notas de v0.9: hacerlo seguro una vez
  sirve a las notas de GitHub y GitLab y a la vista previa.
- **Por qué ahora.** La vista previa reutiliza los cuatro lectores unificados y sus
  presupuestos (v0.7–v0.8) y el lector Markdown de releases (v0.9) mientras están frescos.
  GitLab reutiliza la fuente, el cliente acotado, la caché y las descargas de v0.9. Separar
  la vista previa en otra versión obligaría a reabrir el mismo renderer dos veces seguidas.
- **Por qué no antes ni después.** v0.9.0 se publicó el 2026-11-23 y su alcance está cerrado. Después de v0.10 vienen crear/conectar (v0.11) y escrituras (v0.12–v0.13),
  que no dependen de la vista previa pero sí de las cuentas y capacidades de v0.10.
- **Riesgo.** Superficie nueva de red y credenciales (segundo token y host), descargas sin
  tamaño previo y render de contenido no confiable del repositorio. Mitigación: token solo a
  su host, cachés separadas, redirecciones a hosts listados, sin HTML ni imágenes ni recursos
  remotos, enlaces solo HTTPS absolutos con clic y apertura nativa, límites de lectura
  existentes. Ejecución: la vista previa (lectura local) antes que GitLab (red).
- **Fuera de alcance.** GitLab self-managed y otros servidores; varias cuentas por proveedor;
  clonar, crear o conectar repositorios GitLab; Bitbucket y Azure DevOps; merge requests;
  escribir releases, tags remotos o adjuntos; remotos SSH; Markdown específico de GitLab;
  editar Markdown; HTML crudo, imágenes embebidas y recursos remotos. Decisiones confirmadas:
  sin imágenes Markdown (MV-G1) y sin PAT GitLab en `pull`, `push` ni clonado (MV-G2).
  MV-G3 mantiene pendiente confirmar el contrato documental preciso de GitLab.
- **Renumeración.** Ninguna. El orden de versiones no cambia y no hay bumps de manifiestos.

### 2026-11-23 — Releases compactos con inspección central

Pregunta: el panel lateral mostraba notas, acciones y adjuntos dentro de una lista densa,
duplicaba etiquetas locales que ya aparecen en Referencias y no permitía plegar Autores.

Decisión: **refinar v0.9 antes de publicarla** (petición explícita de David). Releases lista
solo filas compactas; seleccionar una abre su detalle con notas y adjuntos en el área
central. El release estable conocido más reciente recibe un chip. Autores y Releases usan
el plegado durable por worktree ya existente. Las etiquetas locales siguen en Referencias.

- **Por qué ahora.** Corrige la jerarquía observada en la interfaz de CR-14a antes de cerrar
  y publicar la versión; reutiliza la consulta de releases, el discovery de adjuntos y la
  navegación temporal ya presentes.
- **Riesgo.** La nueva vista central debe preservar la selección Git subyacente, mantener
  las notas como texto inerte y conservar las acciones explícitas y sus protecciones.
- **Fuera de alcance.** No se trae una etiqueta ni se descarga un archivo al seleccionar;
  el chip deriva la fecha máxima válida entre releases estables conocidos y no afirma la
  designación oficial «Latest» de GitHub, que no está en el DTO actual.
- **Renumeración.** Ninguna. Se añade CR-17 a la cola de v0.9; los manifiestos siguen sin
  bump y el flujo de publicación no cambia.
- **Actualización de cierre 2026-11-23.** El texto anterior registra la decisión al iniciar
  CR-17. En el cierre para el release commit, los manifiestos ya están en 0.9.0; la cola
  CR-0–CR-17 se archivó y los gates sin evidencia pasan a TASKS. La etiqueta/publicación
  externa sigue el flujo DCL después de la aprobación y el merge del PR.

### 2026-11-09 — Stash: dónde van las escrituras

Pregunta: tras v0.7 (solo lectura), ¿aplicar y descartar se quitan, se adelantan o se
dejan para cuando haya commits?

Decisión: **se conservan, antes de commits y sin renumerar en ese momento** (hoy v0.12, antes de los commits de v0.13, tras la renumeración del registro siguiente).

- **No se eliminan.** Inspeccionar sin poder actuar deja el flujo a medias, y el
  inspector de v0.7 es justo la vista previa que aplicar necesita.
- **No esperan a los commits.** Aplicar no depende de crearlos: checkout, pull y push
  ya escriben sin que existan. Lo que el usuario hace con los cambios aplicados puede
  seguir siendo externo hasta v0.13, igual que hoy.
- **No se adelantan a v0.9–v0.11.** Aplicar y descartar son las primeras escrituras
  que cambian el árbol de trabajo y el reflog. Necesitan antes la base de escrituras
  (exclusión por directorio Git común, recuperación, deshacer) y esa base es la misma
  de ramas y commits; construirla una vez y usar el stash como primer cliente reduce
  el riesgo de v0.13. Aplicar con conflictos requeriría además una interfaz de
  conflictos que sigue sin planificar, por eso se rechaza en vez de resolverse.
- **Regla de adelanto:** si v0.9 construye la base de escrituras (lo exige para traer
  tags), el stash se publica en la primera versión posterior a ella, sin esperar a
  v0.12. Se registra aquí al decidirlo.
- **Agrupación:** la secuencia queda como lectura (v0.4–v0.9), conexión y proveedores
  (v0.10–v0.11) y escrituras locales (v0.12–v0.13), con las de menor riesgo primero.

### 2026-11-09 — Imágenes: se añade como v0.8 y se renumera lo posterior

Pregunta: el roadmap no contemplaba mostrar los binarios de imagen; hoy el lector los
marca como `Binary` y no muestra nada. ¿Se incluye y dónde?

Decisión: **se incluye como v0.8, justo después del stash de solo lectura. Las entregas
posteriores pasan a v0.9–v0.13** (contribuyentes/releases v0.9, proveedores v0.10,
crear/conectar v0.11, escrituras locales seguras v0.12, commits v0.13).

- **Sí corresponde.** Es lectura de historia, el centro del producto, y para diseño web,
  móvil o de juegos buena parte de lo que cambia en un commit son imágenes. Sin esto,
  esos cambios parecen vacíos.
- **Por qué ahora y no después.** Los cuatro lectores de archivos quedan unificados en
  v0.7 (commit, índice, disco y stash comparten la misma política de binarios). Añadir la
  vista mientras ese lector compartido está fresco cuesta una vez; hacerlo tras proveedores
  o escrituras obligaría a reabrirlo con más superficie.
- **Por qué antes de v0.9.** Contribuyentes y releases, proveedores y creación de
  repositorios no dependen de ella ni la necesitan; la línea de lectura local queda
  continua (v0.4–v0.8) antes de abrir la red y los proveedores. Es una entrega pequeña,
  de bajo riesgo y útil por sí sola.
- **Por qué antes de comparar y de commits.** "Comparar dos commits o ramas" (reserva) y la
  revisión de cambios previa a un commit (v0.13) reutilizarán el visor; ya deben heredar
  las imágenes.
- **Riesgo que fija el alcance.** Decodificar contenido de repositorios es una superficie
  de ataque: por eso solo formatos comunes decodificados por el WebView, SVG aislado,
  límites de bytes y dimensiones, y ningún archivo se ejecuta ni se abre fuera de la app.
- **Fuera de alcance.** PDF, audio, vídeo, formatos de diseño (PSD, Figma) y modelos 3D.
  Se evalúan por separado si hay demanda; no se deducen de esta entrega.
- **Renumeración.** Es solo de planificación: no hay versiones aplicadas a manifiestos.
  El contrato del stash escrito (v0.12) y la regla de adelanto no cambian, solo su número.

## Seguimiento y evidencia

Antes de empezar: reconciliar el cierre histórico WS-17 con CI y releases existentes,
conservando las comprobaciones manuales que no tengan evidencia. v0.3.1 es la última
release confirmada en GitHub al registrar este plan; quality de `21ab4ff` y el workflow
de publicación de v0.3.1 finalizaron correctamente. Esto no acredita por sí solo cada
comprobación manual de WS-17.

Las PR de dependencias son mantenimiento separado del alcance funcional. La PR #11
(WebdriverIO) tenía fallo de tipos E2E en los tres sistemas durante la revisión;
revisar su estado antes de actuar, sin atribuir ese fallo a la release publicada.

Este registro autoriza la estrategia de planificación. No inicia implementación,
no cambia versiones de la aplicación ni ejecuta commits, push, PR o publicación.

## Referencias

- [Tareas de ejecución](TASKS.md)
- [Panel izquierdo: acuerdos D01–D50](docs/plan/2026-10-18-panel-izquierdo-ui-ux.md)
- [Plan de tres funcionalidades y contratos de commits](docs/plan/2026-10-08-plan-tres-funcionalidades.md)
- [Release v0.3.1](https://github.com/dcardenasl/GitCanvas/releases/tag/v0.3.1)
- [Quality v0.3.1](https://github.com/dcardenasl/GitCanvas/actions/runs/38659431936)
- [Publicación v0.3.1](https://github.com/dcardenasl/GitCanvas/actions/runs/38664028286)
