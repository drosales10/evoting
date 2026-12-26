# Reglamento Electoral Digital de HUB AgroForest Venezuela

**Sufragio digital sobre la plataforma eVoting**

| | |
|---|---|
| Organización | ONG HUB AgroForest Venezuela |
| Documento | Proyecto base de Reglamento Electoral |
| Versión | 0.2 (sincronizado con Compendio de Reglamentos Internos v5.0) |
| Fecha | 26 de diciembre de 2026 |
| Zona horaria oficial | `America/Caracas` (UTC−4) |
| Destinatarios | Comisión Electoral, Junta Directiva, miembros y auditores |
| Estado | **No aprobado.** No produce efectos hasta que lo apruebe el órgano estatutario competente |

---

## Advertencia previa para quien aprueba este reglamento

La revisión del código de la plataforma, hecha para redactar este proyecto, encontró condiciones que impiden afirmar hoy que el secreto del voto sea oponible a un operador interno.

> **Condición suspensiva (Disposición reglamentaria recomendada).** No debe celebrarse una elección **oficial** de órganos hasta que se corrijan o mitiguen, por acta de la Comisión Electoral, los puntos **L-01** y **L-02** del [Anexo D](#anexo-d-limitaciones-técnicas-conocidas-y-plan-de-remediación):
>
> - **L-01.** *(Parche en código, 26-12-2026.)* El evento `BALLOT_CAST` ya no registra huella del miembro ni del recibo; persiste el riesgo residual **L-03** (correlación por horas en base de datos). Ver Anexo D.
> - **L-02.** *(Parche en código, 26-12-2026.)* El API rechaza arrancar con `VOTER_TEST_MODE` o `VOTER_TEST_CODE` en `production` / `staging`. En `development` sigue siendo obligatorio verificar la configuración (Anexo B).

---

## Cómo leer este documento

| Marca | Significado |
|---|---|
| **[Sistema]** | Funcionalidad implementada en la plataforma. El software la aplica o la ofrece. |
| **Disposición reglamentaria recomendada (DRR)** | Norma que **no está codificada**. La hacen cumplir las personas y los órganos. |
| **Advertencia técnica** | Límite real del software que el reglamento debe cubrir con controles. |
| `[●]` | Dato que debe completar la organización. |

Si el texto de este reglamento y el comportamiento del software difieren, la Comisión Electoral debe dejar constancia, suspender la fase afectada y resolverlo antes de continuar.

---

## Índice

1. [Preámbulo y objeto](#título-i-preámbulo-y-objeto)
2. [Marco normativo](#título-ii-marco-normativo-interno)
3. [Principios del sufragio digital](#título-iii-principios-del-sufragio-digital)
4. [Definiciones](#título-iv-definiciones)
5. [Ámbito de aplicación](#título-v-ámbito-de-aplicación)
6. [Órganos, roles y segregación de funciones](#título-vi-órganos-roles-y-segregación-de-funciones)
7. [Padrón electoral](#título-vii-padrón-electoral-administrativo)
8. [Ciclo electoral](#título-viii-ciclo-electoral)
9. [Planchas y candidatos](#título-ix-planchas-y-candidatos)
10. [Derecho al voto e inhabilitación](#título-x-derecho-al-voto-e-inhabilitación)
11. [Campaña y propaganda](#título-xi-campaña-y-propaganda)
12. [Jornada de votación](#título-xii-jornada-de-votación)
13. [Consulta de estatutos](#título-xiii-consulta-de-estatutos)
14. [Quórum, cierre, escrutinio y verificación](#título-xiv-quórum-cierre-escrutinio-publicación-y-verificación)
15. [Ceremonias y transparencia](#título-xv-ceremonias-transmisión-y-transparencia-agregada)
16. [Blindaje técnico y operativo](#título-xvi-blindaje-técnico-y-operativo)
17. [Impugnaciones, nulidades, revocatoria y sanciones](#título-xvii-impugnaciones-nulidades-revocatoria-y-sanciones)
18. [Disposiciones finales](#título-xviii-disposiciones-finales)
19. [Anexos](#anexo-a-matriz-funcionalidad-del-sistema)

---

## Título I. Preámbulo y objeto

HUB AgroForest Venezuela reúne a personas y organizaciones comprometidas con el manejo forestal sostenible, la agroforestería, la restauración de paisajes y el desarrollo de las comunidades rurales del país. La legitimidad de su trabajo depende de que sus autoridades surjan de una democracia interna libre, verificable y respetuosa de la privacidad de sus miembros.

La gestión responsable de un bosque exige registro, trazabilidad y verificación independiente. La organización aplica ese mismo criterio a su propio gobierno.

**Artículo 1. Objeto.** Este reglamento regula los procesos electorales y de consulta que HUB AgroForest Venezuela realice mediante la plataforma eVoting: principios, órganos, roles, padrón, fases, garantías, prohibiciones, controles, impugnaciones y sanciones.

**Artículo 2. Finalidad.** Proteger ("blindar") el sufragio digital frente a la suplantación, el voto múltiple, la alteración del padrón, la violación del secreto, la manipulación del escrutinio y la publicación de resultados no oficiales.

**Artículo 3. Obligatoriedad.** Obliga a la Junta Directiva, la Comisión Electoral, los operadores de la plataforma, el personal técnico, los proveedores, los candidatos, los apoderados de plancha, los observadores y los electores.

---

## Título II. Marco normativo interno

**Artículo 4. Jerarquía.** Se aplica en este orden:

1. La Constitución de la República Bolivariana de Venezuela y las leyes aplicables.
2. El Acta Constitutiva y los Estatutos de HUB AgroForest Venezuela.
3. Las decisiones de la Asamblea.
4. Este reglamento.
5. El cronograma electoral y las resoluciones de la Comisión Electoral.
6. Los manuales técnicos y operativos.

**Artículo 5. Referencias a validar por asesoría jurídica.** **DRR.** Antes de aprobar, revisar la compatibilidad con: Constitución (arts. 28 y 60, sobre datos personales y vida privada; art. 63 como referente del sufragio libre y secreto); Código Civil en lo relativo a asociaciones civiles; Decreto con Fuerza de Ley sobre Mensajes de Datos y Firmas Electrónicas; y Ley Especial contra los Delitos Informáticos.

**Artículo 5 bis. Alineación con el Compendio de Reglamentos Internos v5.0 (diciembre 2026).** **DRR.** Este proyecto debe leerse junto al *Compendio de Reglamentos Internos HUB AgroForest Venezuela (v5.0)* (Reglamento Electoral, arts. 1–28). La siguiente tabla resume la concordancia y las brechas residuales entre ese texto y la plataforma eVoting al 26-12-2026:

| Tema (Compendio) | Texto relevante | Estado en eVoting |
|---|---|---|
| Comisión Electoral | Arts. 1–4 (integración, inhabilidades) | **DRR** manual; el software solo asigna roles administrativos |
| Padrón dinámico y veda | Arts. 8–9 | Snapshot + congelamiento **[Sistema]**; bitácora de cambios del padrón: **no** (L-04; cubierto por veda y exportaciones XLSX con SHA-256) |
| Derecho al voto | Art. 8: Miembros **Activos y Asociados solventes** | **Parche 26-12-2026:** tipos con voto configurables; por defecto `Activo` y `Asociado`. Tipo vacío rechazado. Solvencia sigue siendo certificación previa de Tesorería (INACTIVE). |
| Incompatibilidad familiar | Art. 11 | Validación **no** automatizada |
| Convocatoria / cronograma −45 días | Arts. 12–14 | Ventanas y fases **[Sistema]**; plazos `[●]` por Comisión |
| Modalidad de voto | Art. 13 (plancha integral / unipersonal `UNINOMINAL`) | **Alineado [Sistema]:** motor `SLATE_PLURALITY`; modalidad `UNINOMINAL` exige un cargo y planchas de un candidato |
| Autenticación (OTP / MFA) | Art. 16 (OTP correo + token emisión; MFA solo operadores) | **Alineado [Sistema]:** OTP de 6 dígitos por correo + token de 10 min; TOTP/MFA obligatorio solo para operadores admin |
| Mayoría y quórum | Art. 19 (30 % 1ª conv. / 15 % 2ª conv. en 15 días; abstención) | **Alineado [Sistema]:** quórum 30 % primera convocatoria; `declare-deserted` sin descifrar y `second-convocation` con 15 % en 15 días |
| Impugnación de resultados | Art. 21 (48 horas; 72 h Comisión; 48 h apelación Tribunal Disciplinario) | **DRR** manual (sincronizado en Arts. 41 y 114) |
| Voto electrónico auditable | Art. 22 | Cifrado, urna, escrutinio local, `/verify` **[Sistema]** con limitaciones Anexo D |

**Artículo 6. Categorías de membresía.**

- **[Sistema]** Por defecto votan los tipos `Activo` y `Asociado`, conforme a los Estatutos del HUB (arts. 9 y 11) y al art. 8 del Reglamento Electoral. La lista es configurable por organización. Un tipo vacío se rechaza en el alta y no confiere voto.
- **Advertencia técnica.** La solvencia y las inhabilitaciones no se calculan en eVoting: Tesorería y el Tribunal Disciplinario deben dejar como `INACTIVE` a insolventes o suspendidos **antes** del snapshot.
- **DRR.** Los Estatutos deben declarar expresamente qué categorías votan y pueden ser electas, en concordancia con la plataforma.

**Artículo 7. Habilitación del voto digital.** **DRR.** Los Estatutos, o una decisión de Asamblea, deben reconocer: el voto digital remoto, la notificación por correo electrónico, el código de un solo uso como medio de identificación y el acta digital firmada como soporte del resultado.

---

## Título III. Principios del sufragio digital

**Artículo 8. Principios.**

| # | Principio | Contenido |
|---|---|---|
| 1 | **Universalidad interna** | Vota todo miembro que cumpla los requisitos, sin discriminación. |
| 2 | **Igualdad** | Un elector, un voto por proceso. |
| 3 | **Libertad** | Nadie puede coaccionar, comprar, condicionar ni exigir prueba del voto. |
| 4 | **Carácter directo y personal** | No hay voto por poder, delegación ni representación. |
| 5 | **Secreto del voto de órganos** | La preferencia por una plancha es secreta. |
| 6 | **Nominalidad en la consulta estatutaria** | Por excepción expresa, la respuesta a cada artículo se publica con el nombre del miembro. |
| 7 | **Urna sin identidad** | La boleta de órganos se guarda sin `member_id`, nombre, documento ni correo. |
| 8 | **Trazabilidad sin revelar preferencia** | Se registra quién participó, nunca por quién votó. |
| 9 | **Verificabilidad del escrutinio** | El acta firmada puede comprobarse fuera de la interfaz. |
| 10 | **Integridad del padrón** | El padrón se fotografía y se congela antes de votar. |
| 11 | **Segregación de funciones** | Ninguna persona controla sola todo el proceso. |
| 12 | **Publicidad** | Cronograma, reglas, planchas y resultados son conocidos. |
| 13 | **Minimización de datos** | Solo se tratan los datos necesarios para el proceso. |

**Artículo 9. Alcance real del secreto.** **[Sistema]** La selección se cifra en el navegador antes de enviarse y la tabla de boletas de órganos (`encrypted_ballots`) no contiene identidad. **Advertencia técnica:** el secreto frente a terceros externos es distinto del secreto frente a quien tiene acceso a la base de datos o a la bitácora (ver L-01 y L-03 del Anexo D). La organización no debe prometer anonimato absoluto mientras esos puntos sigan abiertos.

**Artículo 10. Prohibición general de vincular.** Se prohíbe a toda persona cruzar bitácoras, marcas de tiempo, tokens, recibos, registros del servidor o copias de la base de datos con el fin de identificar la preferencia de un elector. Es falta muy grave, aun cuando no se logre el resultado.

---

## Título IV. Definiciones

| Término | Definición |
|---|---|
| **Plataforma** | Sistema eVoting: portal público, área cliente, área del elector y área de administración. |
| **Realm** | Ámbito de autenticación separado. `ADMIN` para operadores, `VOTER` para electores. |
| **Padrón administrativo** | Registro de miembros de la organización. No es la urna ni contiene votos. |
| **Snapshot de elegibilidad** | Fotografía del padrón tomada al abrir el registro, con la marca elegible/no elegible y su motivo. |
| **Plancha** | Lista de candidatos a los cargos de una elección. Se vota completa. |
| **Cargo o posición** | Puesto a elegir dentro de una elección. |
| **OTP** | Código de seis dígitos de un solo uso para ingresar como elector. |
| **Token de emisión** | Autorización temporal y de un solo uso para depositar una boleta. |
| **Boleta cifrada** | Selección protegida en el navegador con la clave pública del proceso. |
| **Urna** | Conjunto de boletas cifradas. |
| **Recibo** | Huella SHA-256 de la boleta cifrada, con código QR. |
| **Quórum** | Número mínimo de participantes para que el proceso sea válido. |
| **Escrutinio offline** | Descifrado y conteo con la clave privada fuera de la API. |
| **Artefacto de escrutinio** | Archivo con conteos, quórum y hashes de recibos, firmado digitalmente. |
| **Acta digital** | Registro oficial que genera la plataforma al publicar el artefacto. |
| **Piloto** | Ensayo sin efectos estatutarios. |
| **Proceso oficial** | Elección o consulta con efectos vinculantes. |

---

## Título V. Ámbito de aplicación

**Artículo 11. Procesos regulados.**

1. **Elección de órganos** por planchas. **[Sistema]** El único método es `SLATE_PLURALITY`: cada elector escoge **una plancha completa**.
2. **Consulta de estatutos**, con aprobación o rechazo artículo por artículo (Título XIII).

**Artículo 12. Alcance territorial de las elecciones.** **[Sistema]**

| Alcance | Electores incluidos en el snapshot | Ejemplo en HUB AgroForest |
|---|---|---|
| `NATIONAL` | Todos los miembros de la organización | Junta Directiva Nacional, Tribunal Disciplinario |
| `REGIONAL` | Miembros de la región (nivel N2) | Coordinación del Núcleo Guayana o Los Llanos |
| `STATE` | Miembros del estado (nivel N3) | Coordinación estadal de Portuguesa, Mérida o Bolívar |

La consulta de estatutos no tiene alcance territorial: participa el padrón de toda la organización.

**Artículo 13. Comités técnicos forestales.** **[Sistema]** La plataforma no filtra electores por comité, especialidad o sector. **DRR.** La elección de un comité técnico (por ejemplo, Silvicultura y Restauración, Sistemas Agroforestales o Productos Forestales No Maderables) se hace como cargos dentro de una plancha nacional o regional. Si solo debe votar el comité, debe preverse otro mecanismo estatutario; no se permite alterar el estatus o tipo de los miembros para simular ese filtro.

**Artículo 14. Exclusiones.** **[Sistema]** No están implementados: voto en blanco, voto nulo, voto preferencial, voto por cargo individual, representación proporcional, segunda vuelta automática ni referendo revocatorio. **DRR.** El cronograma debe informar a los electores que quien no desee apoyar ninguna plancha puede abstenerse, y que la abstención no suma al quórum.

---

## Título VI. Órganos, roles y segregación de funciones

### Capítulo 1. Roles en la plataforma

**Artículo 15. Roles administrativos.** **[Sistema]** Los roles `SUPER_ADMIN` y `ELECTORAL_JUSTICE` pueden administrar padrón, elecciones, planchas, consultas, transmisión y publicación de actas. Toda consulta se limita a la organización del usuario.

**Advertencia técnica.** En el software ambos roles tienen **los mismos permisos** electorales. La separación entre ellos es solo reglamentaria. No existen roles operativos de auditor, observador, apoderado de plancha ni miembro de comisión sin capacidad de escritura.

**Artículo 16. Autenticación de administradores.** **[Sistema]** Correo y contraseña más segundo factor TOTP (obligatorio fuera del entorno de desarrollo), con rechazo de códigos reutilizados y secreto almacenado cifrado.

**Artículo 17. Separación de realms.** **[Sistema]** `ADMIN` y `VOTER` usan cookies distintas. Una sesión de elector no da acceso a la administración, ni al revés.

**Artículo 18. Elector.** **[Sistema]** Miembro que ingresa con OTP en `/vote/login` y solo puede votar en los procesos activos para los que es elegible.

### Capítulo 2. Comisión Electoral

**Artículo 19. Integración.** **DRR.** Tres miembros principales y dos suplentes, designados por la Asamblea al menos `[●]` días antes de la convocatoria: Presidencia, Secretaría y Vocalía. No pueden integrarla candidatos, apoderados, miembros de la Junta que aspiren a reelección ni sus parientes hasta `[●]` grado.

**Artículo 20. Atribuciones.** **DRR.** Aprobar el cronograma; depurar el padrón; abrir registro, congelar, activar, cerrar y publicar; admitir o rechazar planchas; custodiar las claves; decidir reclamos; levantar actas; declarar resultados o proceso desierto.

**Artículo 21. Matriz de segregación de funciones.** **DRR.**

| Función | Ejecuta | Verifica |
|---|---|---|
| Carga y edición del padrón | Secretaría de la organización | Comisión Electoral |
| Congelamiento | Operador `ELECTORAL_JUSTICE` | Dos comisionados |
| Generación de claves | Custodios designados | Comisión y observadores |
| Activación | Operador autorizado | Segundo comisionado compara huellas |
| Administración del servidor y base de datos | Responsable técnico (sin rol electoral ni clave privada) | Auditor |
| Escrutinio local | Custodios de la clave | Comisión y observadores |
| Publicación del acta | Administrador A (propone) | Administrador B (confirma) |
| Resolución de impugnaciones | Órgano distinto del operador cuestionado | Asamblea o Tribunal Disciplinario |

**Artículo 22. Incompatibilidades.** **DRR.** Nadie puede a la vez: (a) ser candidato y operador; (b) tener acceso a la base de datos y a la clave privada de la urna; (c) proponer y confirmar la misma acta. El punto (c) además lo impide el software cuando la doble aprobación está activa.

**Artículo 23. Altas y bajas de operadores.** **DRR.** Cada cuenta es personal. Se prohíben cuentas compartidas. El alta del segundo factor se hace en presencia de un comisionado. Al cesar un operador se desactiva la cuenta, se **revocan sus sesiones en la base de datos** y se retiran sus roles (ver L-06).

---

## Título VII. Padrón electoral administrativo

**Artículo 24. Naturaleza.** El padrón registra a los miembros y prepara procesos. No contiene votos y no se relaciona con las boletas de órganos.

### Capítulo 1. Altas y carga

**Artículo 25. Vías de alta.** **[Sistema]** Alta individual desde administración o importación XLSX (hoja `Datos` o la primera del libro, máximo 20 MiB), con opción **Solo validar, no guardar cambios** (`dry_run`). La reconciliación usa, en orden, código de registro, documento y correo. Código, documento y correo son únicos en la organización.

**Artículo 26. Protocolo de importación.** **DRR.** Toda importación masiva: (1) se valida primero en modo de prueba; (2) se revisan los errores por fila; (3) se conserva el archivo original con su huella SHA-256; (4) se exporta el padrón antes y después; (5) queda en acta firmada por quien carga y quien verifica.

**Artículo 27. Datos del miembro.** **[Sistema]** Identificación (código, nombre, documento, correo), estatus, tipo, meses de membresía, `Vivo`, datos académicos (título, universidad, menciones, fecha de grado), territorio y foto (JPEG, PNG, WEBP o GIF, hasta 5 MiB).

**Artículo 28. Territorio.** **[Sistema]** Jerarquía N1 (organización), N2 (región), N3 (estado), N4 (municipio) y N5 (centro o punto de votación). El alcance de una elección usa N2 o N3; N4 y N5 sirven para agregados territoriales. **DRR.** Antes de una elección regional o estadal, verificar que cada miembro tenga asignado su territorio. Quien no lo tenga quedará **fuera del snapshot**.

### Capítulo 2. Estatus, tipo y elegibilidad

**Artículo 29. Regla de elegibilidad.** **[Sistema]** Es elegible quien, dentro del alcance territorial, cumple **las tres** condiciones:

1. `status = ACTIVE` (en XLSX, `Activo`);
2. `Vivo` confirmado expresamente como verdadero (un valor vacío **no** cuenta); y
3. tipo incluido en `organizations.voting_member_types` (por defecto `Activo` y `Asociado`). Un tipo vacío se rechaza en el alta y no confiere voto.

El motivo de cada decisión queda guardado en el snapshot.

**Artículo 30. Lo que el sistema no evalúa.** **[Sistema]** No considera solvencia de cuotas, antigüedad (aunque registra los meses de membresía), sanciones disciplinarias ni incompatibilidades. **DRR.** Si los Estatutos exigen esos requisitos, la Comisión los resuelve **antes de abrir el registro**, mediante decisión motivada, notificada e impugnable, que se refleja cambiando el estatus a `INACTIVE`.

**Artículo 31. Calidad del padrón.** **DRR.** Antes de abrir el registro:

- Ningún miembro debe tener el tipo vacío (el sistema lo rechaza en alta e importación y no le confiere voto).
- Todo elector debe tener un correo válido, personal y bajo su control. **[Sistema]** Sin un correo entregable no se envía el OTP y el miembro **no puede votar**.
- Se publica una lista provisional (nombre y código, sin documento ni correo completos) y se abre un lapso de reclamos de `[●]` días.

### Capítulo 3. Ficha, documentos y participación

**Artículo 32. Ficha del miembro.** **[Sistema]** Tiene tres pestañas: **Datos**, **Documentos** y **Participación**.

**Artículo 33. Reseña y documentos.** **[Sistema]** Reseña breve (hasta 4.000 caracteres) y hasta 20 archivos PDF de 10 MiB como máximo, clasificados como hoja de vida, trabajo académico o trabajo científico.

**Artículo 34. Visibilidad para electores.** **[Sistema]** Si el miembro es candidato, la boleta muestra el botón **Hoja de vida**. Los electores elegibles de la elección activa pueden ver la reseña y **todos los PDF** de su ficha.

**DRR.** Al postularse, cada candidato firma un consentimiento informado y revisa sus archivos. Se retiran antes de activar los documentos con datos sensibles (cédula, domicilio, teléfono, salud, datos de terceros).

**Artículo 35. Participación.** **[Sistema]** La pestaña muestra, por elección, si el miembro está en el padrón congelado, si es elegible, el motivo, si votó y cuándo. **No muestra la plancha.** **DRR.** El dato de participación es reservado: se prohíbe usarlo para presionar, premiar o castigar, y entregarlo a planchas o candidatos.

### Capítulo 4. Protección del padrón

**Artículo 36. Eliminación.** **[Sistema]** No se puede eliminar un miembro con referencias electorales (snapshot, candidatura, apoderado, tokens u OTP vigente). En su lugar se inactiva.

**Artículo 37. Veda de modificaciones.** **DRR.** Desde que se abre el registro hasta que se publica el acta:

- No se importan ni editan miembros del alcance del proceso.
- En especial, **no se cambia el correo ni el documento** de ningún elector. Como el OTP llega al correo vigente en la ficha, alterarlo permitiría suplantarlo.
- Una corrección indispensable requiere solicitud del titular verificada en persona o por videollamada, resolución de la Comisión con dos firmas y registro en el libro de incidencias.

**Advertencia técnica.** Las ediciones del padrón **no quedan en la bitácora de auditoría**, y los cambios posteriores al snapshot no lo actualizan. El control consiste en comparar la exportación XLSX tomada al congelar con la tomada al cerrar; toda diferencia se explica en acta.

---

## Título VIII. Ciclo electoral

**Artículo 38. Estados.** **[Sistema]**

```text
DRAFT → REGISTRATION → FREEZE → ACTIVE → CLOSED → TALLIED
```

La plataforma no ofrece retroceso de estado, suspensión, prórroga ni edición de la elección ya creada.

**Artículo 39. Requisitos por fase.**

| Fase | Requisitos que exige el sistema | Qué se puede hacer | Actos reglamentarios (DRR) |
|---|---|---|---|
| **`DRAFT`** (borrador) | Título, inicio y fin con zona horaria, fin posterior al inicio, alcance y quórum. | Definir cargos. | Convocatoria y cronograma publicados. |
| **`REGISTRATION`** (registro) | Estar en `DRAFT`. Se crea el snapshot. | Agregar cargos, planchas y candidatos. | Reclamos de padrón, postulación y admisión de planchas. |
| **`FREEZE`** (congelado) | Estar en `REGISTRATION`. Se registra la fecha de congelamiento. | Solo lectura de cargos, planchas y candidatos. | Acta de congelamiento con conteos y exportación del padrón. |
| **`ACTIVE`** (votación) | Estar en `FREEZE`; hora actual dentro de la ventana; snapshot con igual cantidad que el padrón vigente del alcance; al menos un elegible, un cargo, una plancha y un candidato; cada plancha completa en los cargos obligatorios; clave pública RSA válida. | Votar. | Acta de activación con huellas de clave. |
| **`CLOSED`** (cerrado) | Ventana vencida, quórum cumplido y cantidad de boletas igual a la de participantes. | Escrutar localmente. | Acta de cierre; respaldo de la urna. |
| **`TALLIED`** (escrutado) | Artefacto con firma válida cuyos conteos, recibos, planchas y quórum coinciden con la urna. | Publicar y verificar. | Proclamación y lapso de impugnación. |

**Artículo 40. Fechas y hora.** **[Sistema]** Las fechas se almacenan en UTC y se presentan según `America/Caracas`. **DRR.** Toda convocatoria indica la hora de Caracas. El servidor debe tener la hora sincronizada (NTP).

**Artículo 41. Cronograma mínimo.** **DRR.**

| Hito | Plazo sugerido |
|---|---|
| Convocatoria | D − 45 |
| Depuración y lista provisional | D − 40 a D − 30 |
| Apertura de registro (snapshot) | D − 30 |
| Postulación de planchas | D − 30 a D − 20 |
| Admisión, reclamos y subsanación | D − 20 a D − 12 |
| Congelamiento | D − 10 |
| Campaña | D − 10 a D − 2 |
| Silencio electoral | D − 1 |
| Votación | D (mínimo `[●]` horas; se sugieren 24 a 72) |
| Cierre y escrutinio | Dentro de las 24 horas siguientes al fin |
| Impugnación de resultados | 48 horas tras la publicación (Art. 21 del Compendio v5.0) |

**Artículo 42. Errores detectados.** **[Sistema]** No hay funciones para editar o borrar elecciones, cargos, planchas ni candidatos ya creados. **DRR.** Un error material antes de `ACTIVE` obliga a anular el proceso por resolución y crear una elección nueva. Un cambio en la cantidad de miembros del alcance después de congelar impide la activación y obliga a lo mismo.

**Artículo 43. Prohibición de desbloqueo.** **DRR, de cumplimiento estricto.** El código incluye un guion de mantenimiento (`scripts/unlock_elections.py`) que devuelve elecciones a `REGISTRATION` y, por defecto, **borra boletas, tokens y actas**. Se prohíbe ejecutarlo en producción o sobre datos de un proceso oficial. No debe estar disponible en el servidor oficial. Su uso es falta muy grave.

---

## Título IX. Planchas y candidatos

**Artículo 44. Registro.** **[Sistema]** Las planchas y candidatos se crean solo en `REGISTRATION`, por un `SUPER_ADMIN` o `ELECTORAL_JUSTICE`. No hay portal para apoderados.

**Artículo 45. Validaciones automáticas.** **[Sistema]**

- Nombre de plancha único en la elección; lema opcional; apoderado opcional (debe ser miembro).
- El candidato debe pertenecer a la organización y ser elegible según el snapshot de esa elección.
- El cargo debe pertenecer a la misma elección.
- Una plancha no puede tener dos candidatos para el mismo cargo.
- Para activar, cada plancha debe cubrir todos los cargos obligatorios.

**Artículo 46. Validaciones de la Comisión.** **DRR.** El sistema **no impide** que una persona figure en varias planchas o cargos. La Comisión verifica y prohíbe: doble postulación; candidatos miembros de la Comisión u operadores; incumplimiento de requisitos estatutarios; falta de aceptación escrita.

**Artículo 47. Admisión.** **[Sistema]** La plancha se crea con estado `PENDING` y la plataforma no tiene flujo de aprobación; **toda plancha cargada aparece en la boleta**. **DRR.** Solo se cargan planchas ya admitidas por resolución motivada de la Comisión, previa solicitud escrita.

**Artículo 48. Expediente de postulación.** **DRR.** Nombre y lema; lista completa por cargo; aceptación firmada; apoderado; reseña y hoja de vida; plan de gestión (por ejemplo, restauración de cuencas, viveros, manejo forestal comunitario, formación agroforestal); declaración de conflictos de interés; consentimiento de tratamiento de datos.

**Artículo 49. Información al elector.** **[Sistema]** La boleta muestra plancha, lema, cargos, nombre y foto de cada candidato, biografía de candidatura, reseña y PDF. **El plan de gestión no forma parte de la boleta.** **DRR.** La Comisión publica los planes por un canal oficial, en igualdad de condiciones y antes de la votación; las hojas de vida también, porque en la plataforma solo se ven durante la votación.

**Artículo 50. Ejemplo de cargos.** **DRR.** Presidencia, Vicepresidencia, Secretaría General, Tesorería, Coordinación Técnica Forestal, Coordinación de Sistemas Agroforestales, Coordinación de Núcleos Regionales y Vocalías. Cada cargo se marca como obligatorio u opcional.

---

## Título X. Derecho al voto e inhabilitación

**Artículo 51. Derecho al voto.** Vota quien aparezca como elegible en el snapshot del proceso. **[Sistema]** El snapshot es la única fuente que la plataforma consulta para autorizar el voto.

**Artículo 52. Causas de no elegibilidad.** **[Sistema]**

| Motivo registrado | Causa |
|---|---|
| Miembro INACTIVE | Estatus inactivo |
| Vivo marcado como 0 | Fallecimiento registrado |
| Vivo no confirmado | Campo vacío |
| Tipo sin derecho a voto | Aspirante, Honorario, tipo vacío u otro fuera de `voting_member_types` |
| Fuera del alcance | No figura en el snapshot |

**Artículo 53. Inhabilitaciones estatutarias.** **DRR.** Suspensión disciplinaria firme, insolvencia cuando los Estatutos la sancionen así, o pérdida de la condición de miembro. Exigen debido proceso y se aplican antes de abrir el registro.

**Artículo 54. Reclamos.** **DRR.** Quien se considere excluido reclama antes del congelamiento. Como el sistema no modifica un snapshot ya creado, las correcciones posteriores a la apertura del registro obligan a rehacer el proceso; por ello **el lapso principal de reclamos ocurre antes de abrir el registro**.

---

## Título XI. Campaña y propaganda

Todo este Título es **Disposición reglamentaria recomendada**; la plataforma no gestiona campañas.

**Artículo 55. Libertad y respeto.** Las planchas pueden difundir sus propuestas con veracidad y respeto.

**Artículo 56. Igualdad.** La organización ofrece a cada plancha los mismos espacios y el mismo número de comunicaciones. El padrón con datos personales no se entrega a ninguna plancha; los envíos los hace la organización.

**Artículo 57. Prohibiciones.**

1. Usar recursos, marcas, vehículos, fondos de proyectos o canales institucionales a favor de una plancha.
2. Condicionar apoyos técnicos, plantas, insumos, becas, empleos o participación en proyectos a un voto.
3. Difundir información falsa o agravios.
4. Pedir u ofrecer códigos OTP, recibos, capturas de pantalla o prueba del voto.
5. "Ayudar" a votar tomando el control del dispositivo del elector.
6. Instalar puestos de votación administrados por una plancha.
7. Hacer propaganda durante el silencio electoral.
8. Enviar enlaces que imiten la plataforma.

**Artículo 58. Neutralidad.** Las autoridades en ejercicio, el personal y la Comisión se abstienen de favorecer planchas.

**Artículo 59. Comunidades con baja conectividad.** Se pueden habilitar puntos de acceso neutrales en núcleos regionales, con dispositivo limpio, privacidad visual, cierre de sesión después de cada elector y un testigo que **no** observe la selección.

---

## Título XII. Jornada de votación

### Capítulo 1. Identificación

**Artículo 60. Ingreso.** **[Sistema]** El elector abre `/vote/login`, indica la organización y su correo o documento, y solicita el código. **Advertencia técnica:** el mensaje es genérico, pero la respuesta solo incluye identificador de solicitud cuando se genera un código, por lo que técnicamente permite inferir si un correo o documento está en el padrón (ver L-11).

**Artículo 61. Código de un solo uso (OTP).** **[Sistema]** Seis dígitos, enviado al correo del padrón, válido **5 minutos**, un solo uso, máximo 5 intentos por solicitud; se almacena como huella, no en texto claro.

**Artículo 62. Sesión.** **[Sistema]** Cookies HttpOnly con `SameSite=strict`; el acceso vence en 10 minutos y puede renovarse hasta 7 días. **DRR.** El elector cierra sesión al terminar, en especial en equipos compartidos.

**Artículo 63. Deberes del elector.** **DRR.** El OTP es personal e intransferible. Nadie de la organización lo pedirá. Se vota desde un dispositivo confiable y en privado. Toda anomalía se informa de inmediato.

### Capítulo 2. Emisión

**Artículo 64. Condiciones.** **[Sistema]** La elección debe estar `ACTIVE`, dentro de la ventana horaria, y el elector debe ser elegible y no haber votado.

**Artículo 65. Token de emisión.** **[Sistema]** Se emite al elector autenticado, vale **10 minutos** y se consume **una sola vez**. **DRR.** `BALLOT_ISSUANCE_REQUIRED` debe permanecer en `true`.

**Artículo 66. Cifrado en el navegador.** **[Sistema]** La selección y un valor aleatorio se cifran con **AES-256-GCM**, y la clave de cifrado se protege con **RSA-OAEP-256** usando la clave pública de la elección. El servidor no recibe la preferencia en claro. Se adjunta una prueba de integridad `ballot-integrity-v1`.

**Advertencia técnica.** La prueba de integridad son huellas SHA-256; **no es una prueba de conocimiento cero**. **DRR.** En procesos oficiales, `ZKP_VERIFICATION_ENABLED=true` (nombre técnico del control de la prueba de integridad), previo ensayo completo de votación y escrutinio.

**Artículo 67. Un voto por elector.** **[Sistema]** El servidor bloquea el registro de participación al emitir, rechaza el segundo envío y marca la participación en la misma transacción. El voto **no se puede cambiar ni retirar**.

**Artículo 68. Recibo.** **[Sistema]** El elector recibe la huella SHA-256 de su boleta cifrada y un QR. La consulta pública del recibo confirma que la boleta existe, con proceso, estado y fecha; **no revela el voto ni el nombre**.

**Artículo 69. Uso del recibo.** **DRR.** Se recomienda guardarlo y no compartirlo. Publicado el acta, el elector puede comprobar que su huella figura en la lista de recibos escrutados. El recibo no sirve como prueba de preferencia y nadie puede exigirlo.

### Capítulo 3. Incidentes

**Artículo 70. Fallas.** **DRR.** Se registra hora, alcance y efecto. La plataforma no permite prorrogar la ventana. Si una interrupción impide votar de forma relevante (se sugiere más del `[●]` % de la ventana, o en las últimas `[●]` horas), la Comisión anula y convoca de nuevo.

**Artículo 71. Sin voto asistido por operadores.** Ningún operador o técnico puede votar por un elector, ver su código, crear boletas ni alterar la marca de participación.

---

## Título XIII. Consulta de estatutos

**Artículo 72. Naturaleza.** **[Sistema]** Proceso paralelo, con tablas y urna propias. El elector aprueba o rechaza **cada artículo** y envía **una sola boleta cifrada**.

**Artículo 73. Carácter nominal.** **[Sistema]** A diferencia de la elección de órganos, la boleta de consulta **sí queda vinculada al miembro**, y el acta publica, por cada artículo, el nombre, el código de padrón, la respuesta y el comentario.

> **Aviso obligatorio al elector. DRR.** Antes de votar se informa en lenguaje claro: *"Sus respuestas y comentarios se publicarán con su nombre y podrán ser vistos por cualquier persona en internet."* Se recaba consentimiento. No debe usarse esta modalidad para elegir, remover o sancionar personas.

**Artículo 74. Comentario en el rechazo.** **[Sistema]** Todo rechazo exige comentario de hasta 2.000 caracteres; la aprobación no lo admite. El comentario viaja cifrado y se lee en el escrutinio. **DRR.** Debe referirse al texto y no contener agravios ni datos personales de terceros.

**Artículo 75. Ciclo y texto.** **[Sistema]** `DRAFT → REGISTRATION → FREEZE → ACTIVE → CLOSED → TALLIED`. El texto se organiza en títulos, capítulos y artículos, se edita en `DRAFT` y `REGISTRATION`, y queda fijo al congelar, con una huella (`article_set_hash`).

**Advertencia técnica.** Esa huella se calcula sobre los **identificadores** de los artículos, no sobre su redacción. **DRR.** En el acta de congelamiento se archiva el texto íntegro en PDF con su propia huella SHA-256.

**Artículo 76. Umbrales.** **[Sistema]** Quórum por defecto: 30 %, redondeado hacia arriba. Aprobación de cada artículo por defecto: 50 %, calculada como `aprobados / (aprobados + rechazados)`; alcanzar exactamente el porcentaje aprueba. **DRR.** Si los Estatutos exigen mayoría calificada para reformas (por ejemplo, dos tercios), se configura antes de congelar. Para mayoría estricta, fijar el umbral por encima de 50.

**Artículo 77. Reglas de emisión.** **[Sistema]** Una decisión por cada artículo, sin omisiones ni repeticiones; token de 10 minutos y un solo uso; segundo envío rechazado; recibo que no revela respuestas.

**Artículo 78. Efecto.** **DRR.** El resultado es vinculante solo si los Estatutos le atribuyen ese efecto; en caso contrario es consultivo y requiere ratificación de Asamblea, además de las formalidades registrales aplicables.

**Artículo 79. Publicación.** **[Sistema]** El texto es público en `/cliente/estatutos` desde que está activo; los resultados, cuando está `TALLIED`. **Advertencia técnica:** la consulta pública de resultados informa si la firma es válida, pero no excluye actas de piloto ni sin quórum (ver L-08). **DRR.** No ejecutar pilotos de consulta en la base de producción.

---

## Título XIV. Quórum, cierre, escrutinio, publicación y verificación

### Capítulo 1. Quórum y cierre

**Artículo 80. Quórum.** **[Sistema]** Primera convocatoria: **30 %** de los elegibles del snapshot (miembros activos con cualidad de voto), redondeado al entero superior. Ejemplos: con 200 elegibles, 60 votos; con 1.001, 301 votos. Segunda convocatoria, si la primera quedó desierta: **15 %**.

**Advertencia técnica.** El sistema permite configurar entre 0 y 100 en la primera convocatoria. **DRR.** No fijar un quórum inferior al 30 % en primera ni al 15 % en segunda. Debe constar en la convocatoria.

**Artículo 81. Cierre.** **[Sistema]** Requiere: estado `ACTIVE`, ventana vencida, quórum cumplido, igualdad entre boletas y participantes, y un motivo escrito de 10 a 255 caracteres. Al terminar la ventana ya no se aceptan votos, aunque el cierre no se haya registrado.

**Artículo 82. Proceso desierto.** **[Sistema]** Sin quórum, la elección no puede cerrarse ni escrutarse. El endpoint `declare-deserted` pasa el proceso a `DESERTED` **sin descifrar las boletas**. La segunda convocatoria se crea con quórum del 15 % y debe iniciar dentro de los 15 días continuos siguientes. **DRR.** La Comisión levanta acta de deserción y conserva la urna cifrada.

**Artículo 83. Descuadre.** Si boletas y participantes no coinciden, el sistema impide el cierre. **DRR.** Se preservan la base y los registros, se abre investigación y se suspende toda manipulación de datos.

### Capítulo 2. Escrutinio

**Artículo 84. Clave privada fuera de la plataforma.** **[Sistema]** La API solo acepta claves públicas. La clave privada no se guarda en el servidor de aplicación, la base de datos, el frontend, las sesiones ni los registros.

**Artículo 85. Procedimiento.** **[Sistema]** Con la elección `CLOSED`, el guion `tally_encrypted_ballots.py` (o `tally_statute_ballots.py`) se ejecuta localmente: comprueba la clave, verifica cada recibo, descifra, cuenta y produce un artefacto firmado con **RSA-PSS/SHA-256**. No escribe en la base de datos.

El guion necesita **leer la base de datos**. **DRR.** Se ejecuta en un equipo controlado y limpio, con acceso de solo lectura (o sobre una copia verificada), ante la Comisión y observadores, sin pantallas que expongan boletas individuales. La clave privada nunca se carga al servidor.

**Artículo 86. Publicación del artefacto.** **[Sistema]** Antes de aceptar, el servidor verifica firma, huella de la clave, conteos, lista de recibos, planchas y quórum. Después pasa a `TALLIED` y genera el acta digital.

**Artículo 87. Doble aprobación.** **[Sistema]** Es opcional y configurable: con `REQUIRE_DUAL_TALLY_APPROVAL=true`, un administrador propone y **otro distinto** confirma el mismo artefacto y firma. **DRR.** **Obligatoria** en todo proceso oficial.

**Artículo 88. Acta.** **[Sistema]** El acta digital incluye huella del artefacto, firma, conteos, quórum, resultados por plancha, aprobadores (como huellas) y su propia huella. **DRR.** La Comisión levanta además un acta de proclamación firmada de forma manuscrita o electrónica por sus integrantes y observadores, con la huella del artefacto impresa.

**Artículo 89. Proclamación.** **[Sistema]** La plataforma entrega votos por plancha; no proclama ganador ni resuelve empates. **DRR.** Gana la plancha con más votos. En empate, nueva votación entre las empatadas dentro de `[●]` días. Con plancha única se aplica lo que dispongan los Estatutos (se sugiere exigir el quórum y proclamación por la Comisión).

### Capítulo 3. Publicación y verificación

**Artículo 90. Resultados oficiales.** **[Sistema]** El portal solo publica resultados de elecciones `TALLIED`, con quórum cumplido y sin excepción de piloto.

**Artículo 91. Verificación independiente.** **[Sistema]** En las elecciones de órganos, cualquier persona puede usar `/verify/{huella-del-artefacto}`, descargar el artefacto y comprobarlo con la herramienta `evoting_verify.py` y la clave pública.

**Artículo 92. Qué demuestra y qué no.** Demuestra que el acta firmada no fue alterada y permite a cada elector comprobar que su recibo fue incluido. **No demuestra por sí sola** que el descifrado y conteo hayan sido correctos. **DRR.** Por ello se exige escrutinio ante testigos y, ante impugnación, repetición del conteo con la clave custodiada.

**Artículo 93. Anclaje externo.** **DRR.** La Comisión publica por un canal independiente de la plataforma (acta física, correo a los miembros, redes oficiales): las huellas de las claves al activar y la huella del artefacto al publicar.

---

## Título XV. Ceremonias, transmisión y transparencia agregada

**Artículo 94. Transmisión.** **[Sistema]** Cada elección admite una transmisión de YouTube con estados `SCHEDULED`, `LIVE`, `ENDED` o `ARCHIVED` e hitos: cierre, comparación de claves, publicación y activación del geovisor. La consulta de estatutos no tiene este módulo.

**Advertencia técnica.** La comparación de claves ocurre fuera del sistema. El hito solo la anota y su ausencia genera una advertencia, no un bloqueo.

**Artículo 95. Protocolo de ceremonia.** **DRR.** Se transmiten la apertura, el cierre, la comparación de huellas y la publicación. **Nunca** se muestran claves privadas, contraseñas, códigos, datos personales ni boletas. La transmisión no sustituye al acta.

**Artículo 96. Área cliente y geovisor.** **[Sistema]** `/elections` y `/cliente` ofrecen información pública. El geovisor muestra, para procesos oficiales, elegibles, votantes y porcentaje por unidad territorial, sin nombres.

**Artículo 97. Protección en unidades pequeñas.** **DRR.** Los agregados de unidades con muy pocos electores pueden revelar quién votó. No cargar geometrías o asignaciones N4/N5 publicables con menos de `[●]` electores (se sugiere 10) hasta que exista una supresión automática.

**Artículo 98. Asistentes automáticos.** **[Sistema]** El asistente de preguntas frecuentes es opcional y está fuera de la urna. **DRR.** Sus respuestas son orientativas y no sustituyen este reglamento ni las resoluciones de la Comisión. No debe recomendar planchas.

---

## Título XVI. Blindaje técnico y operativo

### Capítulo 1. Controles implementados

**Artículo 99. Controles del sistema.** **[Sistema]**

| Control | Detalle |
|---|---|
| Separación de realms | Cookies distintas para operadores y electores |
| Cookies | HttpOnly y `SameSite=strict`; atributo `Secure` si `SECURE_COOKIES=true` |
| CSRF | Exigido al votar, al activar, cerrar y publicar, en la transmisión y en las mutaciones de consultas |
| Límite de frecuencia (por minuto, valores por defecto) | OTP 5; inicio de sesión 10; boleta 20; consulta de recibo 60 |
| MFA administrativo | TOTP |
| Aislamiento | Datos filtrados por organización |
| HTTPS | Configuración nginx con redirección de HTTP a HTTPS |
| Bitácora encadenada | Cada evento incluye la huella del anterior |
| Urna | Sin `member_id` en boletas de órganos |

**Advertencia técnica.** La edición del padrón, la apertura de registro, el congelamiento y la carga de planchas no exigen token CSRF (quedan protegidas por sesión y `SameSite=strict`). Los límites de frecuencia son en memoria y pueden eludirse en la configuración actual (L-05).

### Capítulo 2. Auditoría

**Artículo 100. Eventos registrados.** **[Sistema]** Inicio y cierre de sesión administrativa, fallos de MFA, activación y apertura de ceremonia, boleta emitida o rechazada, cierre, propuesta, rechazo y publicación de actas, transmisión; en la consulta de estatutos, además, creación, apertura de registro y congelamiento. La bitácora de una elección se puede exportar en JSON.

**Advertencia técnica.** En las **elecciones de órganos** no se registran: creación de la elección, apertura de registro, congelamiento, cargos, planchas, candidatos ni cambios del padrón.

**Artículo 101. Libro de incidencias.** **DRR.** La Comisión lleva un libro fechado y firmado que cubre lo que la bitácora no registra: cargas y cambios de padrón, registro, congelamiento, planchas, candidatos, cambios de configuración, accesos al servidor y fallas.

**Artículo 102. Custodia de la bitácora.** **DRR.** Exportar al activar, al cerrar y al publicar; calcular la huella y entregar copia a dos custodios. Mientras L-01 esté abierto, la exportación se trata como **documento secreto**: sellada, sin circulación y solo abierta por orden de la instancia de impugnación, omitiendo el vínculo entre actor y recibo.

**Artículo 103. Auditor.** **DRR.** Se designa un auditor independiente, sin credenciales de escritura, con acceso a actas, configuración, artefactos y código de la versión desplegada.

### Capítulo 3. Custodia de claves

**Artículo 104. Generación.** **[Sistema]** `generate_election_keys.py` crea dos pares RSA de 3.072 bits: uno de cifrado y otro de firma. Las claves privadas se escriben **sin contraseña**.

**DRR.**

1. Generar en un equipo limpio y desconectado, por cada proceso. No reutilizar claves.
2. Usar **siempre claves distintas** para cifrar y firmar (el sistema permite usar una sola si no se indica la de firma).
3. Cifrar las privadas con contraseña antes de almacenarlas (el escrutinio admite `EVOTING_PRIVATE_KEY_PASSWORD`).
4. Custodia compartida: el soporte lo guarda un comisionado y la contraseña otro (se sugiere dividirla entre dos o más). La plataforma no implementa firma umbral.
5. Dos copias en soportes separados, con sobres sellados y acta de cadena de custodia.
6. Nunca enviarlas por correo, mensajería o nube, ni pegarlas en formularios.
7. Destruir o archivar según `[●]` una vez vencidas las impugnaciones.

**Artículo 105. Huellas.** **DRR.** Al activar, dos personas comparan la clave pública cargada con la generada. La plataforma calcula la huella sobre el PEM **sin espacios ni salto de línea final**; el archivo `ceremony-manifest.json` la calcula sobre el archivo completo, por lo que ambos valores pueden diferir aunque la clave sea la correcta. Comparar sobre la misma forma.

**Artículo 106. Pérdida o compromiso.** **DRR.** Si se pierde la clave privada o su contraseña, los votos son irrecuperables: el proceso se anula y se repite. Ante sospecha de compromiso antes del escrutinio, se suspende y se anula.

### Capítulo 4. Respaldo y continuidad

**Artículo 107. Respaldos.** **DRR.** Respaldo cifrado de la base antes de abrir el registro, al congelar, periódicamente durante la votación, al cerrar y al publicar. Probar la restauración antes de cada proceso. Las copias están sujetas a la prohibición del Artículo 10.

**Artículo 108. Restauración.** **DRR.** Durante `ACTIVE` no se restaura una copia que pierda boletas ya aceptadas. Si ocurre pérdida, el proceso es nulo.

**Artículo 109. Plan de continuidad.** **DRR.** Contactos, responsable técnico de guardia, proveedor de correo verificado, certificado TLS vigente, contingencia ante cortes eléctricos y de internet, y criterios de suspensión.

**Artículo 110. Congelamiento de la versión.** **DRR.** Desde el congelamiento hasta la publicación no se despliegan cambios de código, esquema ni configuración. Se anota el identificador de la versión (commit). Las correcciones urgentes exigen resolución de la Comisión e informe del auditor.

### Capítulo 5. Piloto y producción

**Artículo 111. Separación.** **DRR.** El piloto usa base de datos, claves, cuentas y dominio distintos, y se rotula "PILOTO" en título y comunicaciones. Sus datos no se migran a producción y sus resultados no se publican como oficiales.

**Artículo 112. Prohibiciones en proceso oficial.**

1. `VOTER_TEST_MODE=true` o un `VOTER_TEST_CODE` definido.
2. `ENVIRONMENT` distinto de `production`.
3. Cierre forzado (`force_pilot`) o publicación con `pilot_override`. **[Sistema]** Solo funcionan en desarrollo con modo de prueba.
4. `SECURE_COOKIES=false`, acceso sin HTTPS o `ADMIN_MFA_REQUIRED=false`.
5. `REQUIRE_DUAL_TALLY_APPROVAL=false` (**DRR**).
6. Ejecutar guiones de desbloqueo o de carga de datos de prueba.

Incumplir los numerales 1, 2, 3 o 6 acarrea la **nulidad** del proceso.

---

## Título XVII. Impugnaciones, nulidades, revocatoria y sanciones

Este Título es íntegramente **Disposición reglamentaria recomendada**. La plataforma no tramita impugnaciones, anulaciones ni sanciones.

### Capítulo 1. Impugnaciones

**Artículo 113. Legitimación.** Cualquier elector del proceso, plancha o candidato.

**Artículo 114. Lapsos y materias.**

| Materia | Lapso | Decide |
|---|---|---|
| Padrón y elegibilidad | 3 días hábiles desde la lista provisional | Comisión |
| Admisión de planchas o candidatos | 3 días hábiles desde la resolución | Comisión |
| Incidentes de votación | Hasta 24 horas tras el fin de la ventana | Comisión |
| Resultados | 48 horas desde la publicación | Comisión (decide en 72 h); apelación única ante el Tribunal Disciplinario en 48 h (Art. 21 del Compendio v5.0) |

**Artículo 115. Requisitos.** Escrito con identificación, hechos, pruebas, norma infringida y petición. Se notifica a los interesados, se oye su respuesta y se decide de forma motivada en `[●]` días hábiles.

**Artículo 116. Pruebas.** Actas, libro de incidencias, artefacto firmado, recibos, exportaciones del padrón, bitácora (con las reservas del Artículo 102) e informe del auditor. **En ningún caso se ordena revelar el voto de una persona.**

### Capítulo 2. Nulidades

**Artículo 117. Causas de nulidad total.**

1. Modo de prueba, cierre forzado o excepción de piloto en proceso oficial.
2. Alteración, inserción o eliminación de boletas; descuadre no explicado.
3. Compromiso o pérdida de la clave privada.
4. Suplantación o alteración del padrón capaz de cambiar el resultado.
5. Violación deliberada del secreto del voto.
6. Falta de quórum.
7. Firma o huella del acta no verificable.
8. Ejecución del guion de desbloqueo sobre el proceso.

**Artículo 118. Nulidad parcial o relativa.** Los vicios que no puedan alterar el resultado ni afecten el secreto se corrigen o se hacen constar sin anular. Se presume la validez; la nulidad debe probarse.

**Artículo 119. Efectos.** Se preserva toda la evidencia, continúan en funciones las autoridades salientes según los Estatutos y se convoca un nuevo proceso dentro de `[●]` días.

### Capítulo 3. Revocatoria

**Artículo 120. Revocatoria.** Procede por las causas y mayorías de los Estatutos. La plataforma no tiene referendo revocatorio; se decide en Asamblea, con voto secreto cuando se trate de personas. La consulta nominal de estatutos no puede usarse para revocar.

### Capítulo 4. Sanciones

**Artículo 121. Faltas y sanciones.**

| Gravedad | Ejemplos | Sanción |
|---|---|---|
| **Leve** | Propaganda en silencio electoral; incumplir formalidades | Amonestación escrita |
| **Grave** | Usar recursos institucionales; difundir falsedades; retrasar actas; compartir cuentas | Retiro del cargo operativo; suspensión de propaganda; suspensión de derechos por `[●]` meses |
| **Muy grave** | Suplantar electores; comprar o coaccionar votos; vincular identidad y voto; manipular padrón, urna o actas; copiar claves; ejecutar desbloqueos o activar modo de prueba | Inhabilitación por `[●]` años, exclusión de la candidatura, expulsión según Estatutos y denuncia ante las autoridades |

**Artículo 122. Debido proceso.** Toda sanción garantiza notificación, defensa, pruebas, decisión motivada y apelación. La aplica el órgano disciplinario estatutario.

---

## Título XVIII. Disposiciones finales

**Artículo 123. Datos personales.** **DRR.** Los datos del padrón se usan solo para fines institucionales, con acceso mínimo, plazo de conservación definido y respuesta a solicitudes de acceso y corrección.

**Artículo 124. Conservación.** **DRR.** Actas y artefactos, de forma permanente; urna cifrada, bitácora y respaldos, al menos `[●]` meses después de firme el resultado.

**Artículo 125. Casos no previstos.** Los resuelve la Comisión conforme a los Estatutos y a los principios del Artículo 8, con decisión escrita y publicada. No puede crear causas de exclusión una vez abierto el registro.

**Artículo 126. Reforma.** Este reglamento no se reforma entre la convocatoria y la proclamación. Toda modificación del software que afecte sus reglas obliga a revisarlo.

**Artículo 127. Vigencia.** Rige desde su aprobación por `[●]` y publicación a los miembros.

---

## Anexo A. Matriz funcionalidad del sistema

| Función | Estado | Cómo se cubre lo faltante |
|---|---|---|
| Padrón, alta individual y XLSX con validación previa | Implementado | Protocolo Art. 26 |
| Elegibilidad por estatus, vivo y tipo | Implementado (configurable por organización; defecto `Activo` y `Asociado`; rechaza tipo vacío) | Art. 6 y L-07 |
| Solvencia, antigüedad, sanciones | No implementado | Art. 30 |
| Territorio N1–N5 y alcance nacional, regional, estadal | Implementado | — |
| Snapshot y congelamiento | Implementado | Veda Art. 37 |
| Bitácora de cambios del padrón | No implementado | Libro de incidencias |
| Planchas y candidatos con validaciones básicas | Implementado | — |
| Edición o borrado de planchas y elecciones | No implementado | Art. 42 |
| Aprobación de planchas | No implementado (solo estado `PENDING`) | Art. 47 |
| Prohibición de doble candidatura | No implementado | Art. 46 |
| Portal de apoderados | No implementado | Comisión carga |
| Voto por plancha completa | Implementado | — |
| Voto en blanco o nulo | No implementado | Art. 14 |
| OTP por correo | Implementado | Correos verificados |
| Cifrado en el navegador | Implementado | — |
| Token de emisión de un uso | Implementado (activo por defecto) | No desactivar |
| Voto único | Implementado | — |
| Recibo y QR | Implementado | — |
| Prueba de conocimiento cero | No implementado | Prueba de integridad por huellas |
| Verificación de la prueba de integridad | Configurable (apagada por defecto) | Activar |
| Consulta de estatutos nominal | Implementado | Consentimiento Art. 73 |
| Quórum | Implementado (30 % por defecto, editable) | Piso Art. 80 |
| Escrutinio local firmado | Implementado | Ceremonia Art. 85 |
| Doble aprobación del acta | Configurable (apagada por defecto) | Obligatoria |
| Proclamación y desempate | No implementado | Art. 89 |
| Publicación y `/verify` | Implementado | Anclaje Art. 93 |
| Transmisión de ceremonia (elecciones) | Implementado | Protocolo Art. 95 |
| Geovisor con participación agregada | Implementado | Umbral Art. 97 |
| Suspensión o prórroga | No implementado | Art. 70 |
| Impugnaciones y sanciones | No implementado | Título XVII |

---

## Anexo B. Checklist de salida a producción (Go-Live)

Marcar cada punto y firmar por Comisión, responsable técnico y auditor. **Un solo punto crítico (★) sin cumplir impide activar.**

### B.1 Jurídico y organizativo

- [ ] ★ Reglamento aprobado y Estatutos compatibles con el voto digital.
- [ ] ★ Categorías con voto coinciden con la regla del software.
- [ ] Comisión designada, sin incompatibilidades.
- [ ] Cronograma publicado en hora de Caracas.
- [ ] Auditor y observadores acreditados.

### B.2 Software

- [ ] ★ L-01 corregido y verificado, o proceso limitado a piloto.
- [ ] ★ L-03 evaluado, con control de acceso a base de datos aprobado.
- [ ] L-05 y L-06 corregidos o mitigados.
- [ ] Migraciones aplicadas y pruebas automatizadas superadas.
- [ ] Versión (commit) anotada y congelada.

### B.3 Configuración

- [ ] ★ `ENVIRONMENT=production`
- [ ] ★ `VOTER_TEST_MODE=false` y `VOTER_TEST_CODE` vacío
- [ ] ★ `SECURE_COOKIES=true` y HTTPS verificado
- [ ] ★ `ADMIN_MFA_REQUIRED=true` y `MFA_ENCRYPTION_KEY` definida
- [ ] ★ `REQUIRE_DUAL_TALLY_APPROVAL=true`
- [ ] ★ `BALLOT_ISSUANCE_REQUIRED=true`
- [ ] `ZKP_VERIFICATION_ENABLED=true`, ensayado
- [ ] `APP_TIMEZONE=America/Caracas`; `CORS_ORIGINS` solo con el dominio oficial
- [ ] Secretos únicos (`JWT_SECRET`, base de datos) y variables de *seed* vaciadas
- [ ] ★ Guion de desbloqueo retirado o inaccesible

### B.4 Infraestructura

- [ ] Servidor actualizado; base de datos sin exposición a internet.
- [ ] Acceso al servidor nominal, mínimo y registrado.
- [ ] Respaldo y restauración probados.
- [ ] Correo de OTP probado con dominios usados por los miembros (incluida carpeta de spam).
- [ ] Monitoreo de `/health` y `/health/ready`.

### B.5 Padrón

- [ ] ★ Importación validada y sin errores pendientes.
- [ ] ★ Todo elegible con correo personal entregable.
- [ ] Sin tipos vacíos; `Vivo` confirmado; territorio completo.
- [ ] Reclamos resueltos; exportación con huella archivada.
- [ ] ★ Al menos dos operadores con MFA, necesarios para la doble aprobación.

### B.6 Claves y ceremonia

- [ ] ★ Claves de cifrado y firma distintas, generadas fuera de línea y protegidas con contraseña.
- [ ] ★ Custodios designados y acta de custodia firmada.
- [ ] ★ Huellas comparadas y publicadas.
- [ ] Ensayo completo (voto, cierre, escrutinio, publicación, verificación) en ambiente separado.
- [ ] Transmisión programada.

### B.7 Documentos operativos por elaborar

El `README.md` del repositorio menciona guías que **no están incluidas** en él. Deben redactarse o incorporarse antes del primer proceso oficial: lista de salida a producción, ceremonia de claves, manual de escrutinio, verificación pública, operación en producción y archivo de piloto.

---

## Anexo C. Glosario en lenguaje sencillo

| Término | Explicación |
|---|---|
| **Cifrado** | Guardar el voto en una "caja cerrada" que solo abre la clave correcta. |
| **Clave pública** | El candado. Puede conocerlo cualquiera y sirve para cerrar la caja. |
| **Clave privada** | La llave que abre la caja. La guarda la Comisión, fuera del sistema. |
| **RSA / AES** | Los dos métodos matemáticos que se combinan para cerrar la caja. |
| **Huella o hash (SHA-256)** | Un código corto que cambia por completo si el contenido cambia. |
| **Firma digital (RSA-PSS)** | Sello que permite comprobar que el acta no fue modificada. |
| **OTP** | Clave temporal que llega al correo y sirve una vez. |
| **TOTP / MFA** | Segundo código, generado en el teléfono del operador. |
| **CSRF** | Ataque en que otra página intenta actuar en su nombre; el sistema usa una contraseña de sesión para impedirlo. |
| **Cookie HttpOnly** | Credencial de sesión que los programas de la página no pueden leer. |
| **HTTPS** | Conexión protegida entre su equipo y el servidor. |
| **Límite de frecuencia** | Tope de intentos por minuto para frenar abusos. |
| **Snapshot** | "Foto" del padrón en un momento dado. |
| **Urna** | Conjunto de boletas cifradas. |
| **Artefacto** | Archivo firmado con los resultados. |

---

## Anexo D. Limitaciones técnicas conocidas y plan de remediación

Observadas en la revisión del código el 26-12-2026. No son una auditoría de seguridad completa; se recomienda contratar una antes del primer proceso vinculante.

| ID | Severidad | Hallazgo | Remediación propuesta | Control transitorio |
|---|---|---|---|---|
| **L-01** | Crítica *(mitigado en código)* | ~~El evento `BALLOT_CAST` vinculaba miembro y recibo en la bitácora.~~ Desde 26-12-2026 solo registra `election_id` sin actor. Datos históricos y correlación L-03 pueden seguir siendo sensibles. | Revisar bitácoras previas; mantener L-03 bajo control. | Bitácora sellada si hubo procesos piloto antes del parche. |
| **L-02** | Crítica *(mitigado en código)* | ~~OTP fijo con `VOTER_TEST_MODE` en cualquier entorno.~~ El API no arranca en `production`/`staging` si el modo de prueba o el código fijo están activos. | Solo `development`; checklist Anexo B. | Verificación doble de configuración. |
| **L-03** | Alta | Aunque la urna no tiene `member_id`, las horas de participación y de consumo del token permiten correlacionarlas con la hora de la boleta si se accede a la base. | Reducir o desacoplar marcas de tiempo; separar la urna. | Acceso restringido, dos personas presentes y prohibición del Art. 10. |
| **L-04** | Alta | Los cambios de padrón, registro, congelamiento y planchas de elecciones no se auditan; se puede cambiar un correo después de congelar. | Auditar y bloquear datos de acceso durante el proceso. | Veda Art. 37 y comparación de exportaciones. |
| **L-05** | Media | El límite de frecuencia toma la primera dirección de `X-Forwarded-For`, que el cliente puede falsificar con la configuración nginx incluida; además vive en memoria de cada proceso. | Confiar solo en la IP que fija el proxy; límite compartido. | Límites adicionales en nginx y monitoreo. |
| **L-06** | Media | La renovación de sesión administrativa no comprueba que la cuenta siga activa y, si no tiene roles, asigna `ELECTORAL_JUSTICE`. | Validar estado y roles al renovar. | Revocar sesiones al retirar un operador. |
| **L-07** | Media *(mitigado en código)* | ~~La regla de tipos con voto estaba fija (S.V.I.F.).~~ Desde 26-12-2026 es configurable por organización; por defecto Activo y Asociado; tipo vacío rechazado. | Mantener la lista alineada a los Estatutos. | Art. 6. |
| **L-08** | Media | Los resultados públicos de consultas no excluyen actas de piloto ni sin quórum. | Aplicar el mismo filtro de las elecciones. | No hacer pilotos en producción. |
| **L-09** | Baja | La prueba de integridad no es de conocimiento cero y la verificación está apagada por defecto. | Activarla; evaluar pruebas verificables en el futuro. | Escrutinio ante testigos. |
| **L-10** | Baja | Las claves privadas se generan sin contraseña. | Cifrarlas al generarlas. | Art. 104. |
| **L-11** | Baja | La solicitud de OTP devuelve un identificador solo cuando existe el miembro, lo que permite enumerar el padrón. | Responder de forma idéntica en todos los casos. | Límite de frecuencia y monitoreo. |

---

## Anexo E. Modelo mínimo de actas

Toda acta incluye: número, proceso, fecha y hora de Caracas, asistentes, versión del software, hechos, incidencias y firmas.

| Acta | Datos específicos |
|---|---|
| Apertura de registro | Alcance; total, elegibles y no elegibles |
| Congelamiento | Conteos; huella de la exportación XLSX; planchas admitidas |
| Activación | Huellas de claves de cifrado y firma; quórum; ventana |
| Cierre | Elegibles, participantes, boletas, quórum requerido |
| Escrutinio y proclamación | Huella del artefacto y del acta digital; votos por plancha; dos aprobadores |
| Declaratoria de desierto o nulidad | Causa, evidencia preservada y nueva fecha |

---

*Fin del proyecto de reglamento. Requiere revisión jurídica, estatutaria y técnica antes de su aprobación.*
