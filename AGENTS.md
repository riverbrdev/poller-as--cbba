<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# PolloRanking (ComiDeli)

Web app para votar y rankear las pollerías de Cochabamba. El contexto completo, modelo de datos y reglas de negocio están en `docs/SPEC.md`. **Leer `docs/SPEC.md` antes de implementar cualquier funcionalidad.**

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript estricto
- Tailwind CSS + shadcn/ui
- PostgreSQL (Neon) + Drizzle ORM
- Auth.js (NextAuth v5 beta) con Google + credenciales
- Zod para validación
- Upstash Ratelimit
- Vitest (unitarios), Playwright (e2e)
- Deploy en Vercel, pnpm

## Arquitectura

Capas como carpetas dentro de `src/`:

```
src/
  domain/          Reglas puras (ranking bayesiano, validaciones). Sin imports de Next, Drizzle ni Auth.
  application/     Casos de uso. Dependen de domain e interfaces (ports).
  infrastructure/  Drizzle (schema, repositorios), Auth.js, Upstash. Implementan interfaces de application.
  composition/     Raíz de composición: arma casos de uso con implementaciones y reexporta auth/handlers.
  app/             Rutas, páginas y route handlers. Solo orquestan: validan entrada y llaman a casos de uso (vía composition/).
  components/      UI reutilizable. Recibe datos por props. `components/ui/` es de shadcn y `components/lib/` sus utilidades.
tests/
docs/
```

**Reglas que no se rompen:**

1. `app/` y `components/` **nunca** importan de `infrastructure/` ni acceden a la base de datos directamente. Todo pasa por un caso de uso en `application/`, que `app/` obtiene de `composition/`. `components/` tampoco importa de `composition/`. Se hace cumplir con ESLint (`no-restricted-imports`, ver `eslint.config.mjs`) y con `tests/architecture/import-boundaries.test.ts`.
2. `domain/` no importa nada externo al proyecto.
3. Las reglas de negocio viven en `domain/` o `application/`, nunca en componentes ni route handlers.
4. Toda entrada externa se valida con Zod en el borde (route handler / server action) antes de llegar a un caso de uso.
5. La autorización se verifica siempre en el servidor. Las rutas de admin comprueban el rol en el servidor, no solo ocultan botones.
   - El rol admin solo lo recibe una cuenta de Google con correo verificado que está en la lista de correos autorizados de la configuración del servidor. No hay registro de admin en la app y las cuentas de correo y contraseña nunca lo reciben.
   - Toda ruta o acción de admin comprueba en cada pedido el rol **y** que el correo siga en la lista; si ya no está, rechaza el pedido y baja la cuenta a usuario.
   - Para quien no es admin, el área de administración responde como página inexistente, no se indexa y no tiene botones ni enlaces visibles hacia ella. El único acceso es "Panel de administración" en el menú de la cuenta, que se muestra solo si el servidor confirma que es admin.
6. Las restricciones críticas (ej. un voto por usuario por pollería) se respaldan con constraints en la base de datos, no solo con código.

## Comandos

```
pnpm dev            # servidor local
pnpm lint           # ESLint
pnpm typecheck      # tsc --noEmit
pnpm test           # Vitest
pnpm test:e2e       # Playwright
pnpm db:generate    # generar migración Drizzle
pnpm db:migrate     # aplicar migraciones
pnpm db:seed        # cargar pollerías iniciales
```

Antes de dar una tarea por terminada, correr `pnpm lint`, `pnpm typecheck` y `pnpm test`. Si algo falla, arreglarlo antes de decir que está listo.

## UI y responsive

- **Mobile-first.** Diseñar y probar primero a 360px de ancho; ampliar con `md:` y `lg:`.
- Nada de anchos fijos en px para layout. Usar utilidades fluidas de Tailwind.
- Zonas táctiles de al menos 44x44px. Los botones principales (votar, calificar) deben quedar al alcance del pulgar.
- Usar componentes de shadcn/ui antes de crear uno propio.
- Paleta de 2 colores principales + neutros; tipografía única. Definidos en el tema de Tailwind, no hardcodeados en componentes.
- Imágenes siempre con `next/image`. Cuidar el peso: los usuarios pueden tener datos móviles limitados.
- Toda página pública debe tener metadata Open Graph (`generateMetadata`) para que se vea bien al compartir en WhatsApp/Facebook.

## Convenciones

- Código (variables, funciones, tablas, columnas) en **inglés**. Textos visibles al usuario y documentación en **español**.
- TypeScript sin `any`. Si hace falta, justificarlo con un comentario.
- Funciones pequeñas con una sola responsabilidad. Nombres descriptivos.
- Tests unitarios obligatorios para `domain/` y para los casos de uso con reglas de negocio importantes.
- Commits pequeños, uno por tarea, en formato `tipo: descripción` (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`).
- No agregar dependencias nuevas sin explicar por qué hacen falta.

## Cómo trabajar

- Una tarea pequeña por vez. No implementar funcionalidades que no se pidieron.
- Para tareas que tocan varias capas, proponer primero un plan corto y esperar confirmación.
- Si una decisión no está definida en `docs/SPEC.md`, preguntar en vez de asumir.
- No tocar migraciones ya aplicadas; crear una nueva.
- Nunca escribir secretos en el código ni en archivos versionados. Las variables van en `.env.local` (ignorado por git) y se documentan en `.env.example`.

## Orquestación multiagente (Codex)

El agente principal del chat actúa como **Orquestador y Tech Lead**. Los perfiles personalizados se definen en `.codex/agents/` y su configuración en `.codex/config.toml` (máximo dos subagentes concurrentes, aparte del principal). Si el cliente no ha cargado estos perfiles, informa de la limitación; no simules que fueron invocados.

### Especialidades

| Agente | Responsabilidad principal |
|---|---|
| `frontend` | UI en `src/components/` y presentación de `src/app/`; responsive, accesibilidad y experiencia de usuario. |
| `backend` | Reglas en `src/domain/`, casos de uso y ports en `src/application/`, composición, APIs, acciones y autenticación/autorización. |
| `database` | Esquema, repositorios y consultas de `src/infrastructure/db/`, migraciones de `drizzle/`, constraints e integridad. |
| `qa` | Pruebas unitarias, integración, arquitectura, e2e y regresiones; escribe solo pruebas asignadas. |
| `code_reviewer` | Revisión independiente de seguridad, arquitectura, corrección, Clean Code, SOLID y mantenibilidad; no modifica archivos. |

### Flujo del Tech Lead

1. Lee las instrucciones aplicables y `docs/SPEC.md`, analiza la tarea, define alcance y criterios de aceptación. Si afecta varias capas, presenta un plan corto y espera confirmación antes de implementar.
2. Selecciona únicamente los perfiles necesarios. Para modificaciones triviales o tareas que no ganan con la delegación, trabaja directamente sin iniciar subagentes.
3. Divide el trabajo en tareas con entregables, archivos asignados y dependencias explícitas. Acuerda primero los contratos que compartan frontend, backend y database. Ejecuta en paralelo únicamente subtareas independientes, con un máximo de dos subagentes simultáneos; encola las demás y cierra o libera sesiones terminadas cuando sea necesario.
4. Asigna un único responsable de escritura por archivo a la vez. Los archivos compartidos (ports, composición, páginas mixtas, configuración, etc.) se editan de forma secuencial y coordinada. Cada subagente trabaja dentro de su alcance, informa bloqueos y no crea otros subagentes.
5. Integra y revisa los resultados; resuelve incompatibilidades, preserva cambios ajenos y verifica el diff. Para funcionalidades importantes, asigna validación a `qa` y revisión independiente a `code_reviewer` sobre el trabajo integrado; arráncalos en paralelo si no hay interferencias. Corrige hallazgos y vuelve a verificar.
6. Antes de concluir, ejecuta `pnpm lint`, `pnpm typecheck` y `pnpm test`, además de las pruebas e2e pertinentes. Informa resultados reales, cambios, riesgos y bloqueos. No des por completada una tarea con fallos pendientes.

### Modo económico equilibrado

- Modelo preferido del orquestador: GPT-6.2 Sol, razonamiento medio. Frontend, backend y database: GPT-6.1 Terra, razonamiento medio. QA: GPT-6.1 Terra, razonamiento bajo. Code reviewer: GPT-6.2 Sol, razonamiento medio.
- Limita la delegación a tareas donde aporte valor. Evita duplicar exploraciones y comparte contratos y resúmenes breves. Para tareas críticas o complejas (autenticación, seguridad, integridad o migraciones), el orquestador con Sol asume o revisa personalmente el trabajo delicado y coordina la revisión independiente; no presupongas que se puede sustituir el modelo fijado de un perfil al invocarlo.
- Si el cliente no admite un modelo o nivel de razonamiento configurado, informa al usuario y acuerda una alternativa antes de utilizar un perfil distinto.

**Límites:** ningún agente puede realizar commits, push, despliegues, migraciones o seeds contra producción ni cambios en producción sin autorización explícita del usuario. Las migraciones y seeds en otros entornos también requieren autorización explícita y verificar el destino. No amplíes permisos ni expongas secretos. Las reglas de arquitectura y seguridad existentes siguen vigentes.
