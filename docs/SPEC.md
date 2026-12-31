# SPEC — Ranking de Pollos de Cochabamba

> Nombre de marca: **ComiDeli** (en toda la app y en Stitch). El nombre del proyecto en código/repo sigue siendo PolloRanking hasta decidir el dominio.

## 1. Qué es

Web app de entretenimiento donde la gente de Cochabamba califica pollerías y se arma un ranking público del mejor pollo de la ciudad. Hay que registrarse para votar. Las personas pueden sugerir pollerías nuevas, que entran a una cola de aprobación manual.

**Objetivo principal:** que sea fácil de compartir (links con preview en WhatsApp/Facebook/Instagram) y que se use desde el celular.

**No es objetivo (v1):** monetización, reseñas largas, criterios configurables (los 4 criterios de calificación son fijos: sabor y crocancia, cantidad y porción, atención y rapidez, local), app nativa, multi-ciudad.

## 2. Usuarios y roles

| Rol | Puede |
|---|---|
| Visitante | Ver ranking, ver perfil de cada pollería |
| Usuario (logueado con Google o con correo y contraseña) | Todo lo anterior + calificar, comentar, sugerir pollerías, reportar comentarios |
| Admin (los desarrolladores cuyo correo está en la lista autorizada del servidor; solo ingresando con Google verificado) | Todo lo anterior + aprobar/rechazar sugerencias, ocultar pollerías y comentarios, resolver reportes |

## 3. Modelo de datos

**users**: id, username (único, nombre público), google_id (único, opcional), password_hash (opcional), name, email (único), avatar_url, role (`user` | `admin`), created_at
- `username`: 3 a 20 caracteres, letras, números y guion bajo. Se compara sin distinguir mayúsculas (índice único sobre `lower(username)`). Es lo único que se muestra públicamente; nunca se muestra `name` ni `email`.
- Constraint CHECK: al menos uno de `google_id` o `password_hash` debe tener valor. Postgres permite varios NULL en un índice único, por eso `google_id` puede ser opcional sin chocar entre cuentas de contraseña.
- Cuentas de Google nuevas nacen sin `username` y deben elegirlo antes de poder calificar, comentar o sugerir.

**restaurants**: id, name, slug (único), zone, address, maps_url, photo_url, status (`active` | `hidden`), created_at

**ratings**: id, user_id, restaurant_id, flavor_score, portion_score, service_score, place_score (1–10 cada una, obligatorias), comment (opcional, máx. 280 caracteres), status (`visible` | `hidden`), comment_status (`visible` | `hidden`, por defecto `visible`), created_at, updated_at
- Índice único en `(user_id, restaurant_id)`.
- CHECK `between 1 and 10` en cada `*_score`.
- `updated_at` queda sin uso en v1: los votos no se editan (regla 1).
- `status` oculta el voto completo (no cuenta en la nota). `comment_status` oculta solo el comentario y la nota sigue contando (regla 8).

**rating_helpful_votes**: rating_id, user_id, created_at
- Marca "Útil" de una persona sobre una reseña. Clave primaria `(rating_id, user_id)`: una marca por persona y reseña.
- Se borra en cascada si se borra el voto o el usuario.
- El contador no se guarda: se cuenta siempre. No influye en la nota ni en el ranking.

**suggestions**: id, user_id, name, zone, address, maps_url (opcional), status (`pending` | `approved` | `rejected`), reviewed_by, reviewed_at, created_at

**reports**: id, user_id, rating_id, reason, status (`open` | `resolved`), created_at

## 4. Reglas de negocio

1. Un usuario puede tener **una sola calificación por pollería** y **no puede editarla en v1**: un segundo envío se rechaza ("Ya calificaste esta pollería"). Se garantiza con índice único en la base de datos, no solo en código.
2. Para calificar hay que estar logueado y tener `username`.
2a. **Dos formas de acceso**: Google, o correo y contraseña (registro propio). No hay verificación de correo ni recuperación de contraseña en v1: ambas requieren enviar correos y por ahora no hay dominio propio para hacerlo.
2b. **No se unen cuentas automáticamente.** Si alguien entra con Google y su correo ya existe como cuenta de contraseña (o al revés), se rechaza con un mensaje que indica el método con el que se registró. Motivo: sin verificación de correo, unirlas permitiría que alguien se registre con el correo ajeno y conserve acceso después de que la víctima entre con Google.
2c. Registro y login propios tienen rate limiting por IP (Upstash) para frenar cuentas falsas y fuerza bruta. Contraseña mínima de 8 caracteres, guardada solo como hash.
3. Las sugerencias quedan en `pending` y **no aparecen públicamente** hasta que un admin las apruebe. Al aprobar se crea el `restaurant`.
4. Antes de enviar una sugerencia, el sistema busca nombres parecidos y avisa si ya existe algo similar (evitar duplicados).
5. Una pollería solo entra al ranking cuando tiene **al menos 10 calificaciones** (constante configurable). Antes aparece como "en votación".
6. El ranking usa **promedio bayesiano**, no promedio simple:
   `score = (v / (v + m)) * R + (m / (v + m)) * C`
   - `v` = votos de la pollería, `R` = su promedio, `m` = mínimo de votos (10), `C` = promedio de los promedios (`R`) de todas las pollerías activas con al menos un voto. Cada pollería pesa lo mismo en `C`, sin importar cuántos votos tenga.
   - La nota de cada voto es el promedio simple de sus 4 criterios, en escala 1–10. `R` es el promedio de esas notas.
   - Solo cuentan los votos `visible` de pollerías `active`. Una pollería sin votos no tiene nota.
   - La nota que se muestra (en el ranking y en el perfil) es siempre esta nota bayesiana, también con menos de 10 votos. Se calcula sin redondear y solo se redondea a 1 decimal al mostrarla.
7. Rate limiting: máximo de 10 calificaciones por usuario por hora y 3 sugerencias por usuario por día (valores iniciales, ajustables).
8. Los comentarios ocultos por moderación no cuentan en la vista pública, pero la calificación se mantiene salvo que el admin oculte la calificación completa.
9. **Marcas "Útil"**: hay que estar logueado y tener `username`. Una marca por persona y reseña (se puede quitar). Nadie puede marcar su propia reseña. Solo se marcan reseñas con comentario visible. Límite inicial: 60 marcas por usuario por hora. "Comentarios destacados" lista las reseñas con más marcas.

## 5. Pantallas (mobile-first)

- **Ingresar**: botón "Continuar con Google" + formulario de correo y contraseña + link a "Crear cuenta" y "Seguir viendo el ranking". Diseño en Stitch.
- **Crear cuenta**: registro con Google o con `@usuario`, correo y contraseña. Diseño en Stitch.
- **Elegir nombre de usuario**: onboarding tras el primer ingreso con Google. Diseño en Stitch.
- **Home / Ranking**: lista ordenada por score, filtro por zona, botón de compartir. Cada tarjeta tiene los botones "Votar" (lleva a Calificar) y "Mapa" (abre la ubicación de la pollería). En el header, quien no ingresó ve "Participar"; con sesión se ve su avatar, que abre un menú con "Mi perfil" y "Cerrar sesión" (y "Panel de administración" si es admin).
- **Perfil de pollería** (`/polleria/[slug]`, público): se llega tocando la foto o el nombre en la home. Foto, zona, dirección, mapa, nota bayesiana, nº de votos, posición en el ranking o "En votación · N de 10 votos", promedio de cada criterio, botones "Calificar esta pollería" y "Compartir". Reseñas de 10 en 10 ("Cargar más"), con filtros "Todas", "Comentarios destacados" y "Con comentarios"; cada una muestra `@usuario`, fecha, nota, las 4 notas, comentario y botón "Útil". Quien acaba de votar ve su reseña marcada como "Tu reseña". Diseño en Stitch ("Detalle y Reseñas").
- **Calificar** (`/calificar/[slug]`): 4 criterios (Sabor y crocancia, Cantidad y porción, Atención y rapidez, Local) con escala segmentada del 1 al 10, nota general en vivo, barra de progreso y comentario opcional. Si el usuario ya votó, ve sus notas en solo lectura. Diseño en Stitch.
- **Sugerir pollería**: formulario corto con aviso de posibles duplicados.
- **Mi perfil** (`/mi-perfil`, requiere sesión): hoy muestra los datos de la cuenta (avatar o iniciales, nombre, `@usuario`, correo y forma de ingreso: Google o correo y contraseña) y el botón "Cerrar sesión". Pendiente: mis calificaciones y estado de mis sugerencias. Diseño en Stitch.
- **Admin** (protegido; solo los admins ven "Panel de administración" en el menú de su cuenta): al iniciar sesión, un admin entra directo a esta pantalla; para el resto responde como página inexistente. Primera entrega (spec 003): saludo y aviso de "próximamente". Después: analíticas de votos (004), moderación de comentarios con lista de palabras prohibidas + IA (005), cola de sugerencias, reportes y ocultar pollerías.
- **Compartir**: preview (Open Graph) en cada perfil y en el ranking.

### Rangos gastronómicos en Mi perfil

- Principiante: 0–4 calificaciones válidas; Explorador ComiDeli: 5–19; Foodie experto: 20–39; Crítico gastronómico: 40–99; Leyenda ComiDeli: 100 o más.
- Cuenta cada calificación visible de un local activo, con o sin comentario. Ocultar solo el comentario no afecta el rango. Las demás calificaciones se conservan en el historial privado, pero no suman al rango. El rango y el progreso se calculan a partir de los datos existentes, no se almacenan.
- El perfil muestra el contador de calificaciones válidas, rango actual, progreso hacia el siguiente rango e historial privado de locales calificados.
- Administrador es una insignia honorífica adicional, que solo se muestra si la comprobación de acceso de administrador del servidor resulta exitosa. No otorga permisos y no depende del nombre de usuario.
- Influencer es una insignia honorífica reservada a asignación administrativa futura; no se concede automáticamente ni se asigna a ninguna cuenta en esta entrega.
- En las reseñas públicas, incluso para visitantes sin sesión, se muestra el rango gastronómico actualizado del autor; si es administrador autorizado, se muestra solamente Administrador. Cuando se habilite la asignación de Influencer, se mostrará junto al rango gastronómico, salvo que sea administrador. No se publican correos, nombres reales ni identificadores de cuenta.

### Amigos

- Usuarios con sesión y `username` pueden buscar por el inicio del nombre (3–20 caracteres, sin distinguir mayúsculas, `@` opcional). Resultados de 20 en 20, solo nombres de usuario y estado de la relación con quien busca.
- Una solicitud pendiente se convierte en amistad bilateral únicamente cuando la acepta su destinatario. El remitente puede cancelarla; el destinatario, rechazarla. Cualquiera de los dos puede eliminar una amistad aceptada. Rechazar, cancelar o eliminar quita la relación.
- La tabla `friendships` almacena `requester_id`, `recipient_id`, `status`, `created_at` y `accepted_at`. Cada pareja de cuentas solo tiene una fila, sin importar la dirección. No se permite autoamistad; las claves foráneas eliminan relaciones al borrar una cuenta. Las transiciones son atómicas y condicionadas a estado y dirección.
- `/amigos` es privada y no indexable. Incluye lista, solicitudes recibidas y enviadas, búsqueda e indicador de pendientes. Se accede desde el menú de cuenta y Mi perfil. Los perfiles públicos muestran solamente el estado de amistad de quien los visita (no el de terceros, ni listas públicas de amigos).
- Acceso directo a la búsqueda en la navegación principal: «Buscar amigos» en computadora y «Amigos» en la barra inferior de celular. Si hace falta ingresar, al terminar se abre la pestaña de búsqueda.
- No se exponen nombres reales, correos, fotos ni identificadores de cuenta, ni se cambia la privacidad de favoritos o calificaciones. Límite inicial: 20 mutaciones y 60 búsquedas por usuario por hora.
- Activación por entorno: aplicar primero la migración de amistades; después configurar `FRIENDSHIPS_ENABLED=true`. Mientras esté desactivada, los perfiles existentes no consultan la tabla nueva.

## 6. Requisitos no funcionales

- **Responsive real**: diseñado primero para 360px de ancho. Sin anchos fijos en px.
- **Accesibilidad básica**: contraste suficiente, zonas táctiles de al menos 44px, navegación por teclado, textos alternativos en imágenes.
- **Rendimiento**: pensado para datos móviles limitados. Imágenes optimizadas con `next/image`, sin librerías pesadas innecesarias.
- **Seguridad**: validación de toda entrada con Zod, autorización verificada en servidor (nunca confiar en el cliente), sin secretos en el repo.
- **Moderación**: botón de reportar en cada comentario (pendiente: no entra en el perfil de pollería por ahora). Comentarios solo sobre la comida/experiencia.

## 7. Stack

Next.js (App Router) + TypeScript · Tailwind + shadcn/ui · PostgreSQL en Neon · Drizzle ORM · Auth.js (Google + Credentials, sesiones JWT) · Zod · Upstash Ratelimit · Vitest + Playwright · GitHub Actions · Deploy en Vercel.

## 8. Plan de implementación

1. Scaffold del proyecto, estructura de carpetas, lint, Vitest, deploy vacío a Vercel.
2. Neon + schema Drizzle + migración inicial + seed con 15–25 pollerías precargadas.
3. Dominio puro: ranking bayesiano con tests unitarios.
4. Ranking y perfil de pollería públicos (sin login).
5. Auth: Google, registro y login con correo y contraseña (librería de hash a definir), elección de `username`. Requiere migración nueva para `users`.
6. Calificar (caso de uso + índice único + rate limiting).
7. Sugerencias + panel de aprobación.
8. Pulido: previews al compartir, SEO, estados vacíos, manejo de errores.

## 9. Preguntas abiertas

- ¿Fecha de cierre de votación (ej. fin de mes) o ranking continuo?
- ¿Nombre definitivo del proyecto y dominio? (Con dominio propio se podrían agregar verificación de correo y recuperación de contraseña.)
