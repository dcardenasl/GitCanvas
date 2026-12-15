# MV-1: contraste en vivo de la documentación de GitLab

**Fecha:** 2026-11-30  
**Alcance:** volver a contrastar los contratos de URL, campos, permisos y límites citados en «Hallazgos de MV-1» del [plan v0.10](../../plan/2026-11-29-v0.10-implementacion.md#hallazgos-de-mv-1).  
**Resultado:** confirmado para los puntos que los documentos oficiales especifican. Los límites de producto identificados abajo son decisiones locales, no afirmaciones de GitLab.

## Evidencia oficial

- [REST API](https://docs.gitlab.com/api/rest/): las rutas de proyecto aceptan ID o ruta URL-encoded; `per_page` admite hasta 100. GitLab.com puede omitir cabeceras de paginación; clientes deben admitir su ausencia.
- [Project releases API](https://docs.gitlab.com/api/releases/): lista y consulta por tag bajo `/projects/:id/releases`; documenta los campos de release y `upcoming_release` para releases futuras.
- [Release links API](https://docs.gitlab.com/api/releases/links/): documenta `name`, `url`, `direct_asset_url`, `link_type` y las rutas de listar/consultar links.
- [Release fields](https://docs.gitlab.com/user/project/releases/release_fields/): documenta los archivos fuente ZIP, TAR.GZ, TAR.BZ2 y TAR, y el enlace permanente de descarga basado en `filepath`.
- [Repositories API](https://docs.gitlab.com/api/repositories/): `GET /projects/:id/repository/archive[.format]` acepta `sha` para identificar ref/tag; GitLab.com limita este endpoint a 5 solicitudes por minuto.
- [Tags API](https://docs.gitlab.com/api/tags/): confirma la colección y el detalle de tags, incluyendo nombre, target, commit y metadata asociada.
- [Access token scopes](https://docs.gitlab.com/security/tokens/access_token_scopes/): `read_api` habilita lectura de API y `read_repository` lectura del repositorio.
- [Personal access tokens](https://docs.gitlab.com/user/profile/personal_access_tokens/): para HTTPS Git el PAT se usa como password con username no vacío; `read_repository` permite clonar/leer.
- [GitLab.com rate limits](https://docs.gitlab.com/user/gitlab_com/rate_limits/): ante HTTP 429 se debe respetar `Retry-After`; no se infiere una cuota común para endpoints de releases o tags.

## Contraste con el plan

Las rutas y campos usados por MV-1 están respaldados por las APIs enlazadas. Los paths de proyecto deben codificarse al insertarlos como `:id`; el cliente limita `per_page` a 100 y trata los headers de paginación como opcionales. El presupuesto local de 2–20 segmentos y la preservación de mayúsculas/minúsculas son límites conservadores del producto: la documentación consultada no promete normalización de case ni impone ese rango.

Los scopes descritos en el plan son de lectura y corresponden a los usos indicados. No se justifica pedir `api`, `write_repository` o `read_user` para las operaciones contempladas. El plan acota los reintentos ante 429 para evitar giro automático.

La API de links documenta `direct_asset_url`; los archivos fuente documentados incluyen los cuatro formatos enumerados arriba. La política de no reenviar el PAT en redirects y la validación local de host/path son controles del cliente, no garantías atribuidas a GitLab.

## Límite de esta verificación

Esto verifica documentación y contrato; no prueba comportamiento contra una instancia ni sustituye las pruebas del cliente implementado. No se encontró en estas referencias un compromiso de normalización de mayúsculas/minúsculas ni un límite numérico compartido de releases/tags; el plan no depende de ellos.
