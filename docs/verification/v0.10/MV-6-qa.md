# MV-6 — verificación independiente

**Veredicto: PASS**  
**Baseline:** `8019de40426291d68c826e01fd9c9225ce8ddc16`.

- Pruebas cubren releases publicados/próximos, listado con tope de 1.000, detalle remoto
  y traer tag con acción explícita.
- Los IDs IPC inválidos se rechazan antes de REST.
- `gitlab_listing_projects_provider_ids_and_joins_local_tags` y
  `repository_history_listing_does_not_change_refs_or_commit_graph` comprueban que listar
  no altera refs, snapshots ni IDs/padres del historial.

QA independiente revisó criterios C1–C6 y emitió PASS. El cierre de la cadena conserva
el gate de MV-21b indicado en [MV-4](MV-4-qa.md).

**Seguimiento de dependencia (2026-12-03):** el gate histórico MV-21b referido arriba
quedó resuelto con QA PASS e integración en `dev`; véase [MV-21b](MV-21b-qa.md) y el
[manifiesto](../../../runs/2026-11-30-revision/MV-21-procedencia.md).
