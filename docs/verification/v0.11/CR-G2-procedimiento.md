# CR-G2: procedimiento de verificación manual de v0.11

Gate CR-G2 de la [verificación de v0.11](../v0.11.md), decisión CR-D7. Lo ejecuta David con su token classic:
las suites nunca llaman a la red real, así que esta es la única prueba contra GitHub de verdad. Dura unos 20
minutos. Al terminar, David borra los repositorios de prueba y devuelve la tabla de evidencia (al final).

## Antes de empezar

- **Token.** Un token classic con el permiso `repo` guardado en la aplicación (el mismo de siempre). Si no está
  guardado, se carga desde el selector de GitHub antes de abrir el diálogo de crear.
- **Aplicación.** Desde la raíz del proyecto: `npm run tauri dev`. Es la compilación de desarrollo, con la red real.
- **Carpetas de prueba.** Crea dos carpetas vacías fuera de cualquier repositorio, por ejemplo
  `~/gitcanvas-cr-g2/cr-g2-cuenta` y `~/gitcanvas-cr-g2/cr-g2-cittvm`. Los nombres de repositorio que se
  proponen salen del nombre de la carpeta.
- **Qué no hacer.** No uses carpetas con trabajo real ni repositorios con nombres que ya uses. Todo lo que se
  cree se borra al final.

## Casos

Anota el resultado de cada paso en la tabla del final. «Esperado» es lo que debe ver quien prueba.

### A. Cuenta personal

1. En la biblioteca de proyectos pulsa **Nuevo repositorio** y elige `cr-g2-cuenta`.
   Esperado: la carpeta pasa a ser un repositorio sin commits y se abre el diálogo «Nuevo repositorio».
2. Comprueba el diálogo. Esperado: nombre propuesto `cr-g2-cuenta`, propietario «tu cuenta», casilla
   «Repositorio privado» marcada, y un resumen que dice privado y vacío, sin subir nada.
3. Pulsa **Crear repositorio**. Esperado: mensaje «Repositorio creado y conectado como origin».
4. En github.com, abre el repositorio. Esperado: existe, es **privado** y está **vacío** (sin README, licencia ni
   `.gitignore`).
5. De vuelta en la aplicación, con el repositorio abierto: **Primer push** sin commits. Esperado: el botón no se
   ofrece y el texto dice que falta un commit.
6. Haz un commit desde un terminal (`git commit --allow-empty -m "test: cr-g2"`) y vuelve a la aplicación.
   Pulsa **Primer push** y confirma en «Subir por primera vez». Esperado: «main subida a origin» (o la rama
   que corresponda). En GitHub aparece el commit. En el terminal, `git status -sb` muestra la rama siguiendo
   `origin/<rama>`.

### B. Organización CITTVM

> Con el rol actual de David en CITTVM (`member`, comprobado el 2026-12-14) GitHub responde 403 al crear.
> Los pasos 7 y 8 solo pasan con una organización donde David sea propietario o tenga permiso de crear
> repositorios. Con CITTVM tal como está, el paso 7 prueba el camino del 403: esperado, mensaje de permiso
> insuficiente (el token, o que la organización permita crear) y ningún repositorio nuevo.

7. Repite 1 a 4 con `cr-g2-cittvm` y elige **CITTVM** en «Propietario». Si CITTVM no aparece en la lista (solo
   sale si ya tienes repositorios en ella), usa «Otra organización» y escribe su login.
   Esperado: el repositorio se crea dentro de CITTVM, privado y vacío.
8. Repite 6 sobre ese repositorio. Esperado: igual que en A.

### C. Nombre ya existente

9. Elige otra carpeta vacía llamada `cr-g2-cuenta` (por ejemplo `~/gitcanvas-cr-g2/otro/cr-g2-cuenta`), pulsa
   **Nuevo repositorio** y crea con la cuenta personal. Esperado: no se crea nada, aparece el aviso de que ya
   existe y la opción «Conectar este repositorio». Comprueba en GitHub que no se duplicó.
10. Pulsa **Conectar este repositorio**. Esperado: `origin` queda apuntando al repositorio existente.

### D. Conectar sin crear

11. En una carpeta con repositorio sin `origin`, usa **Conectar remoto** con una URL HTTPS de un repositorio de
    prueba. Esperado: «Remoto conectado como origin».
12. En un repositorio que ya tiene `origin`, el botón no escribe nada: muestra la URL y la nota de que cambiarla
    llega en una versión posterior.

### E. Token con menos permisos (opcional, si quieres probar el 403)

13. Con un token classic que tenga solo `public_repo`, intenta crear un repositorio **privado**. Esperado: mensaje
    de permiso insuficiente que nombra el permiso que falta, y ningún repositorio nuevo en GitHub. Vuelve a
    guardar tu token normal al terminar.

## Evidencia que debes devolver

Rellena la tabla y pégala en la conversación (o dime «todo bien»). Con eso actualizo
`docs/verification/v0.11.md` con la evidencia real y cierro CR-G2.

| Paso | Resultado (PASS, FAIL o no probado) | Qué viste si no fue lo esperado |
|---|---|---|
| 1 a 4 (cuenta, crear) | | |
| 5 (sin commits, sin push) | | |
| 6 (primer push y upstream) | | |
| 7 (CITTVM, crear) | | |
| 8 (CITTVM, push) | | |
| 9 y 10 (nombre existente y conectar) | | |
| 11 y 12 (conectar sin crear, origin existente) | | |
| 13 (403, opcional) | | |

Si algo falla, no lo reintentes varias veces: copia el mensaje exacto que muestra la aplicación. La creación no
se reintenta sola y no guarda estado, así que repetir un paso con otro nombre es seguro.

## Limpieza

Borra a mano los repositorios de prueba en github.com (Settings, «Delete this repository»): los de la cuenta
personal y los de CITTVM, es decir `cr-g2-cuenta` y `cr-g2-cittvm`. La aplicación no borra repositorios. Luego
puedes eliminar `~/gitcanvas-cr-g2`.
