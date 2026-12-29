## Veredicto: PASS

**Tarea:** EL-23
**Revisión:** 1
**Baseline revisado:** `e96a010c225a1166fa7add5a1fe8c0c29836b7e4..4463019b0e2d97557be9b89cd0e79cb640a98af6`
**Alcance:** `crates/gitcanvas-core/src/provider/credentials.rs`

### Contexto recibido

- Plan y aceptación: tarea `EL-23` (Carril S, plan `v0.11`, depende de `EL-22`) y criterios `C1` y `C2` entregados en el paquete DCL.
- Diff y baseline: diff de `e96a010c225a1166fa7add5a1fe8c0c29836b7e4` a `4463019b0e2d97557be9b89cd0e79cb640a98af6`, acotado exclusivamente a `crates/gitcanvas-core/src/provider/credentials.rs`.
- Contexto adicional del entorno QA: lectura directa de `crates/gitcanvas-core/src/provider/credentials.rs` para verificar números de línea y contexto completo del módulo; no se ejecutaron comandos en esta sesión QA.

### Criterios de aceptación

| ID | Criterio | Evidencia directa | Resultado | Bloqueante |
|---|---|---|---|---|
| C1 | con `e2e`, un token guardado se lee y se borra desde almacenes distintos del mismo proceso y los proveedores siguen aislados; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core --features e2e provider::credentials`. | En `crates/gitcanvas-core/src/provider/credentials.rs:129-172`, bajo `#[cfg(feature = "e2e")]`, `keyring_store()` devuelve `Arc::new(E2eMemoryStore)` respaldado por el `static` de proceso `E2E_ENTRIES` (`Mutex<Option<HashMap<Provider, String>>>`) y `keyring::Entry` queda excluido de la compilación (`#[cfg(not(feature = "e2e"))]`, línea 4). La prueba `e2e_store_is_shared_across_instances_and_isolated_by_provider` (`crates/gitcanvas-core/src/provider/credentials.rs:554-578`) verifica el backend (`assert_eq!(super::STORE_BACKEND, "memory")`, línea 559), guarda y lee desde llamadas distintas a `keyring_store()` (`assert_eq!(read_token_with(&*keyring_store(), Provider::Github).unwrap(), GITHUB_PAT)`, líneas 561-565), confirma aislamiento entre proveedores (`assert!(!has_token_with(&*keyring_store(), Provider::Gitlab).unwrap())`, línea 566; y que borrar GitHub dos veces mantiene GitLab en `assert_eq!(read_token_with(&*keyring_store(), Provider::Gitlab).unwrap(), GITLAB_PAT)`, líneas 568-575) y verifica el borrado final de ambos proveedores (`assert!(!has_token_with(...))`, líneas 571 y 577). Salida del runner: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core --features e2e provider::credentials` (código 0, `resultado_mecanico: PASS`). | PASS | no |
| C2 | sin `e2e` las pruebas de credenciales siguen en verde y el almacén es el llavero; Pruebas: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core provider::credentials`. | En `crates/gitcanvas-core/src/provider/credentials.rs:93-109` y `164-167`, bajo `#[cfg(not(feature = "e2e"))]`, `keyring_store()` sigue devolviendo `Arc::new(KeyringStore)` que opera sobre `keyring::Entry::new(service(provider), ACCOUNT)`. La prueba `default_build_uses_the_system_keyring` (`crates/gitcanvas-core/src/provider/credentials.rs:580-584`) afirma `assert_eq!(super::STORE_BACKEND, "keyring")` (línea 583), y el resto de pruebas unitarias del módulo (`provider_tokens_are_isolated_and_deleted_independently`, `token_normalization_and_storage_failures_keep_their_contract`, etc.) permanecen intactas. Salida del runner: `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core provider::credentials` (código 0, `resultado_mecanico: PASS`). | PASS | no |

## Suites

Todas las ejecuciones siguientes fueron realizadas por el runner sobre el HEAD entregado (`4463019b0e2d97557be9b89cd0e79cb640a98af6`); esta sesión QA no ejecutó comandos.

| Comando | Código de salida | Resultado observado |
|---|---:|---|
| `npm test` | 0 | Ejecutado por el runner (`vitest run`): `Test Files 120 passed (120)`, `Tests 1173 passed (1173)`, `PASS`. |
| `npm run lint` | 0 | Ejecutado por el runner (`eslint . --max-warnings=0`): sin errores ni advertencias, `PASS`. |
| `npm run typecheck` | 0 | Ejecutado por el runner (`tsc --noEmit`): sin errores, `PASS`. |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core --features e2e provider::credentials` | 0 | Ejecutado por el runner: `PASS` (la salida adjunta recoge la cola de binarios de integración ejecutados tras las pruebas unitarias del crate). |
| `PATH="$HOME/.cargo/bin:$PATH" cargo test -p gitcanvas-core provider::credentials` | 0 | Ejecutado por el runner: `PASS` (la salida adjunta recoge la cola de binarios de integración ejecutados tras las pruebas unitarias del crate). |
| `npm test && PATH="$HOME/.cargo/bin:$PATH" cargo test --workspace` | 0 | Perfil completo ejecutado por el runner antes de esta sesión (`cobertura.perfil_completo.codigo_salida: 0`). |

### Hallazgos

Ninguno.

## Observaciones no bloqueantes

- `STORE_BACKEND` (`crates/gitcanvas-core/src/provider/credentials.rs:120-125`) valida la rama de compilación condicional mediante la misma guarda `#[cfg(feature = "e2e")]` / `#[cfg(not(feature = "e2e"))]` que selecciona `keyring_store()`. En la compilación con `e2e`, además, la exclusión condicional de `use keyring::Entry;` y `struct KeyringStore` garantiza en tiempo de compilación que el binario E2E no referencia el llavero del sistema.
- En el paquete recibido, la salida truncada de ambos comandos `cargo test` muestra solo las últimas líneas de `Running tests/...` (sin el resumen `test result: ok`), aunque el código de salida 0 y `resultado_mecanico: PASS` acreditan la pasada completa.

## Límites y gates pendientes

- Esta revisión QA no ejecutó comandos localmente (modo solo lectura según protocolo); toda evidencia de ejecución corresponde a las salidas adjuntas por el runner.
- La prueba E2E motivadora mencionada en el diseño (`e2e/remote-setup.spec.ts` en app compilada con `--features e2e` en macOS) no forma parte de los comandos de aceptación de `EL-23` y no fue verificada en esta tarea. Gate propuesto: `V11-VERIFY` — ejecutar `e2e/remote-setup.spec.ts` con el binario compilado con `--features e2e` en el cierre de `v0.11` para confirmar la eliminación del aviso del llavero de macOS.

C1: PASS
C2: PASS

```json
{"dcl": "qa/1", "veredicto": "PASS", "criterios": [{"id": "C1", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/provider/credentials.rs:129-172 y prueba e2e_store_is_shared_across_instances_and_isolated_by_provider (lineas 554-578, asserts en 559, 562-566, 571-575, 577); runner cargo test -p gitcanvas-core --features e2e provider::credentials exit 0 PASS", "accion": "ninguna"}, {"id": "C2", "resultado": "PASS", "responsable": "ninguno", "evidencia": "crates/gitcanvas-core/src/provider/credentials.rs:93-109, 164-167 y prueba default_build_uses_the_system_keyring (lineas 580-584, assert en 583); runner cargo test -p gitcanvas-core provider::credentials exit 0 PASS", "accion": "ninguna"}], "hallazgos": []}
```
