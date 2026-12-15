# MV-18: evidencia de `cargo test -p gitcanvas-core`

Ejecución reproducible en macOS desde el worktree `tarea/MV-18`, sobre el HEAD `e063f03f24e5bea1efa65ad75087e878c6d5f30e` (el único cambio posterior al código `2bafb2a99a636ecbe20613f2320e3f757fa8261c` fue el informe QA r2).

```text
Comando: cargo test -p gitcanvas-core
Código de salida: 0
Resumen: 21 suites/binarios; 368 aprobados; 0 fallidos; 4 ignorados
Prueba GitLab: gitlab::path::tests::preserves_case_and_validates_gitlab_path_bounds ... ok
Doc-tests: 0 fallidos
```

La primera ejecución desde el sandbox de QA reportó `PermissionDenied` al crear archivos temporales para pruebas con loopback; no se atribuyó al parser. Esta repetición ejecutada desde la sesión normal del repositorio terminó correctamente y no dejó cambios en el árbol.
