# Consulta de estatutos

Cada organización puede someter su estatuto a los miembros. El texto se organiza en títulos, capítulos y artículos. El miembro recorre el documento, aprueba o rechaza cada artículo y envía **una sola boleta cifrada**. Si rechaza un artículo, el comentario es obligatorio. Al publicar el acta, cada respuesta queda con el nombre del miembro.

La consulta no usa la tabla `elections` ni la urna de planchas. El voto a una plancha sigue anónimo: `encrypted_ballots` no guarda `member_id`. Aquí la fila `statute_ballots` sí guarda `member_id`, porque el resultado pedido es nominal. El comentario viaja dentro del sobre cifrado y solo se lee en el escrutinio offline.

Migración: `apps/backend/alembic/versions/0015_statute_consultations.py`.

## Dónde se usa

| Superficie | Ruta | Quién |
|---|---|---|
| Backoffice | `/admin/estatutos` | `SUPER_ADMIN` o `ELECTORAL_JUSTICE` |
| Papeleta | `/vote` | Elector con sesión. La consulta aparece encima de la papeleta de planchas |
| Lectura pública | `/cliente/estatutos` y `/cliente/estatutos/{id}` | Cualquiera, cuando el texto ya está activo, cerrado o escrutado |
| Resultados públicos | `GET /api/v1/public/statutes/{id}/results` | Solo si el estado es `TALLIED` y la firma verifica |

Las mutaciones de administración exigen CSRF del realm `ADMIN`. Emitir el token de un solo uso y depositar la boleta exigen CSRF del realm `VOTER`.

En el navegador, `adminFetch` y `voterFetch` piden `/api/...` al mismo origen del frontend. Next reescribe esa ruta hacia la API (`next.config.ts`), así la página no depende de CORS ni de abrir el sitio como `localhost`.

## Estados

```
DRAFT → REGISTRATION → FREEZE → ACTIVE → CLOSED → TALLIED
```

| Estado | Qué se puede hacer |
|---|---|
| `DRAFT` | Crear la consulta y editar títulos, capítulos y artículos |
| `REGISTRATION` | El padrón ya está fotografiado. El texto sigue editable |
| `FREEZE` | El texto queda fijo. Se calcula `article_set_hash` |
| `ACTIVE` | Ventana abierta. El elector elegible envía su boleta |
| `CLOSED` | Ya no se aceptan boletas. Se puede escrutar en local |
| `TALLIED` | Acta firmada publicada. Los resultados muestran el nombre |

No hay alcance territorial: el padrón es el de toda la organización. El texto se edita en el sitio, no como versiones históricas apiladas.

## Elegibilidad

Al abrir el registro se crea una fila `statute_member_status` por cada miembro de la organización, con `evaluate_voter_eligibility`:

- `members.status = ACTIVE`
- `members.alive = true` (un valor vacío no cuenta como vivo)
- tipo incluido en `organizations.voting_member_types` (por defecto `Activo` y `Asociado`); un tipo vacío no confiere voto

Quien no cumple queda en el snapshot como no elegible, con el motivo. Activar exige que el número de filas del snapshot coincida con el padrón actual y que haya al menos un elegible. Si el padrón cambió después de la foto, hay que rehacer la consulta.

## Texto

Jerarquía: título → capítulo → artículo. El número de artículo es único dentro de la consulta, no dentro del capítulo.

- Título y capítulo: número y descripción.
- Artículo: número y texto.
- Hace falta al menos un artículo para congelar.
- `article_set_hash` es el SHA-256 de los UUID de artículo en minúsculas, ordenados y unidos por comas.

Umbrales al crear la consulta (se pueden cambiar mientras el texto sea editable):

- Quórum de participación: 30 % por defecto. El mínimo de boletas es el techo de `elegibles × porcentaje / 100`.
- Aprobación de un artículo: 50 % por defecto. El artículo se aprueba si `aprobados / (aprobados + rechazados) × 100` alcanza ese porcentaje.

## Boleta

Una boleta cubre todos los artículos congelados. No hay envíos sueltos por artículo. Un segundo envío del mismo miembro responde `409`.

Reglas del texto en claro, compartidas por el navegador (`canonicalStatutePlaintext`) y por Python (`canonical_statute_plaintext`):

- Una decisión por cada artículo congelado, sin repetir ni omitir.
- `approved: true` no lleva comentario.
- `approved: false` exige comentario, recortado, de hasta 2000 caracteres.
- Claves ordenadas, sin espacios. Los `article_id` van en minúsculas.

Ejemplo:

```json
{"decisions":[{"approved":false,"article_id":"...","comment":"Observación"},{"approved":true,"article_id":"..."}],"nonce":"..."}
```

El navegador cifra ese texto con la clave pública de la consulta (RSA-OAEP-256 y AES-256-GCM), el mismo sobre que usa la elección. La prueba es `statute-integrity-v1`, distinta de `ballot-integrity-v1`:

| Campo | Contenido |
|---|---|
| `commitment` | SHA-256 del texto en claro exacto |
| `payload_binding` | SHA-256 de `sobre:commitment` |
| `article_set_hash` | El hash congelado de la consulta |

Antes de guardar, el servidor comprueba el sobre, la prueba y que el token de emisión (10 minutos, un solo uso) pertenezca a ese miembro y a esa consulta. No descifra el voto. La fila guarda `member_id`, el sobre, el hash del recibo y el payload del QR.

El recibo público (`/r/{hash}`) confirma que la boleta existe. No devuelve el voto ni el nombre. `process_kind` vale `statute`.

## Operación de la comisión

Roles: `SUPER_ADMIN` y `ELECTORAL_JUSTICE`. Prefijo `/api/v1/admin`.

| Acción | Método y ruta | Condición |
|---|---|---|
| Listar / crear | `GET` y `POST /statutes` | Crear deja la consulta en `DRAFT` |
| Ver / editar / borrar | `GET`, `PATCH`, `DELETE /statutes/{id}` | Editar y borrar solo en `DRAFT` o `REGISTRATION` |
| Títulos | `POST /statutes/{id}/titles`, `PATCH` y `DELETE .../titles/{title_id}` | Mismos estados editables |
| Capítulos | `POST /statutes/{id}/chapters`, `PATCH` y `DELETE .../chapters/{chapter_id}` | Igual |
| Artículos | `POST /statutes/{id}/articles`, `PATCH` y `DELETE .../articles/{article_id}` | Igual |
| Abrir registro | `POST /statutes/{id}/open-registration` | Solo `DRAFT` |
| Congelar | `POST /statutes/{id}/freeze` | Solo `REGISTRATION`, con al menos un artículo |
| Activar | `POST /statutes/{id}/activate` | Solo `FREEZE`, dentro de la ventana, con padrón intacto |
| Cerrar | `POST /statutes/{id}/close` | Solo `ACTIVE`, ventana vencida y quórum cumplido |
| Preparar escrutinio | `GET /statutes/{id}/tally-readiness` | Conteos, sin descifrar |
| Publicar acta | `POST /statutes/{id}/tally` | Solo `CLOSED` |
| Ver resultados | `GET /statutes/{id}/results` | Solo `TALLIED` |

Activación: PEM público de cifrado (`public_key`, SubjectPublicKeyInfo). `signing_public_key` es opcional y debe ser otra clave pública RSA. No se acepta una clave privada. Las mismas claves de `python -m scripts.generate_election_keys --out-dir <dir>` sirven para una elección o para una consulta. La privada no entra a la API, a la base ni al frontend.

Cierre: cuerpo `{ "reason": "...", "force_pilot": false }`. El motivo tiene entre 10 y 255 caracteres. `force_pilot` solo existe si el entorno es `development` y `VOTER_TEST_MODE` está activo. El cierre exige que el número de boletas coincida con el número de miembros marcados como votantes.

## Elector

Prefijo `/api/v1/voter`. Hace falta sesión de elector.

- `GET /statutes`: consultas `ACTIVE`, en ventana, para las que el miembro es elegible.
- `GET /statutes/{id}`: texto, clave pública, hash del conjunto de artículos y si ya votó.
- `POST /statutes/{id}/issuance-token`: token de un solo uso, 10 minutos.
- `POST /statutes/{id}/ballots`: el sobre cifrado. Responde el hash del recibo.

## Lectura pública

Prefijo `/api/v1/public`.

- `GET /statutes`: consultas `ACTIVE`, `CLOSED` o `TALLIED`.
- `GET /statutes/{id}`: el texto. No incluye respuestas.
- `GET /statutes/{id}/results`: solo `TALLIED`, tras verificar la firma del artefacto.

La pantalla de cliente usa las variables de color del tema, claro y oscuro. Al imprimir, el documento del estatuto sale en tinta oscura sobre blanco.

## Escrutinio

Con la consulta en `CLOSED`, en una máquina que tenga la clave privada y no esté conectada a la API:

```bash
cd apps/backend
python -m scripts.tally_statute_ballots --consultation-id UUID --private-key encryption-private.pem
```

Opcional: `--signing-key signing-private.pem` y `--out acta.json`. Si la privada está cifrada, `EVOTING_PRIVATE_KEY_PASSWORD` la abre. El comando imprime el artefacto `statute-tally-v1` y la firma, y no escribe en la base (`persisted: false`).

El artefacto ordena los artículos por título, capítulo y número. Dentro de cada artículo, las respuestas van por nombre y luego por `member_id`. Incluye conteos, `meets_threshold`, el quórum y los hashes de recibo ordenados.

En `/admin/estatutos`, con la consulta cerrada, se pega el JSON (`artifact` + `signature`) y un motivo de publicación. Si `require_dual_tally_approval` está activo, la publicación pide la segunda aprobación, igual que el acta electoral. El servidor vuelve a comprobar el texto de los artículos, los conteos, que cada votante nombrado coincida con un miembro que sí votó, y que el comentario solo aparezca en un rechazo. El acta guardada es `statute-acta-v1`.

## Auditoría

Eventos: `STATUTE_CREATED`, `STATUTE_REGISTRATION_OPENED`, `STATUTE_FROZEN`, `STATUTE_ACTIVATED`, `STATUTE_KEY_CEREMONY_OPENED`, `STATUTE_CLOSED`, `STATUTE_KEY_CEREMONY_CLOSED`, `STATUTE_TALLY_PROPOSED`, `STATUTE_TALLY_REJECTED`, `STATUTE_TALLIED`.

## Pruebas

`apps/backend/tests/test_statute_protocol.py` cubre el congelado, el segundo envío, el conjunto completo de artículos, el comentario solo en el rechazo, el vector canónico, que el sobre oculta el comentario hasta la clave correcta, el acta con nombres, y que la urna de planchas sigue sin `member_id`.
