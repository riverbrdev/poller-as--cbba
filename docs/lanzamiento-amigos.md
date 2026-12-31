# Lanzamiento seguro de Amigos

## Antes de publicar

La migración `0012_short_the_renegades` añade únicamente la tabla `friendships`, sus constraints, claves foráneas e índices. No modifica registros de las tablas existentes. No necesita seed. La migración y las dos pruebas E2E originales ya se ejecutaron en DEV; falta correr las pruebas actualizadas de navegación tras añadir el acceso directo.

1. Confirmar en Neon que `DATABASE_URL` local pertenece a DEV y coincide con `E2E_EXPECTED_DB_HOST` y `SEED_EXPECTED_DB_HOST`.
2. Con `FRIENDSHIPS_ENABLED=true` en `.env.local` y el puerto 3000 libre, ejecutar:

   ```powershell
   pnpm lint
   pnpm typecheck
   pnpm test --maxWorkers=4
   pnpm test:e2e tests/e2e/friendships.spec.ts tests/e2e/navigation.spec.ts
   pnpm build
   ```

3. Verificar en 360 px y escritorio el acceso directo, login, búsqueda, solicitud, aceptación, listas y eliminación. Confirmar también que ranking, mapa, salas y perfil conservan sus accesos.
4. Confirmar que el árbol de cambios solo incluye Amigos y su navegación, y que `.env.local` sigue ignorado. Hacer `git fetch origin main` y comprobar que no hay commits remotos sin integrar antes del commit/push. No forzar el push.

## Despliegue por etapas

1. Confirmar la autorización de commit, push y operaciones de producción. En Vercel, mantener `FRIENDSHIPS_ENABLED=false` (o sin definir) en Production. Publicar el código de main con la migración versionada, pero sin activar Amigos. Verificar que el despliegue queda Ready y que las páginas actuales funcionan.
2. En Neon, confirmar la rama Production y un punto de restauración disponible. La URL de producción debe provenir del entorno Production de Vercel o del panel de esa rama; no reutilizar `DATABASE_URL` de DEV. El host de producción previamente confirmado para el proyecto es `ep-jolly-pine-b6tzzfcu-pooler.c-2.sa-east-1.aws.neon.tech`; si el dashboard muestra otro, detenerse y verificar la configuración.
3. Desde una terminal local con acceso a Neon, comprobar que el registro `drizzle.__drizzle_migrations` está alineado con `drizzle/meta/_journal.json`, que la última migración aplicada es `0011_group_rooms` (o `0012_short_the_renegades` si ya se aplicó), y que no existen migraciones anteriores pendientes. Si hay diferencias o la tabla existe sin su registro, detenerse; no resolverlo a ciegas.
4. Aplicar únicamente la migración pendiente con `pnpm db:migrate`, proporcionando **la URL Production verificada como `DATABASE_URL` temporalmente**. No sobrescribir `.env.local` ni dejar variables de producción en la terminal de desarrollo. No usar seeds ni realizar pruebas e2e contra Production. Verificar que `0012` figura aplicada y que la tabla y sus restricciones existen antes de continuar. Véase el bloque protegido más abajo.
5. En Vercel, configurar `FRIENDSHIPS_ENABLED=true` únicamente en Production y volver a desplegar el mismo código. El indicador se evalúa en el servidor y puede quedar fijado durante la compilación, por lo que cambiar la variable sin redesplegar no es suficiente.
6. Verificar manualmente la portada, acceso Amigos, ranking, mapa, salas y Mi perfil. Las pruebas con cuentas ficticias deben permanecer exclusivamente en DEV. No publicar ni modificar información de usuarios reales durante el humo de producción.

### Comando de migración protegido (PowerShell 7)

**Solo después de la autorización de producción y la comprobación del host en el dashboard.** Se pide la URL sin mostrarla, se comprueba el historial completo antes de migrar y se restaura el entorno local aunque falle un paso. El preflight es de solo lectura; si falla, no se ejecuta la migración.

```powershell
$previousUrl = $env:DATABASE_URL
$env:FRIENDSHIPS_PROD_URL = Read-Host 'URL de Neon Production verificada' -MaskInput
try {
  @'
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
const expected = "ep-jolly-pine-b6tzzfcu-pooler.c-2.sa-east-1.aws.neon.tech";
try {
  const url = process.env.FRIENDSHIPS_PROD_URL;
  if (!url || new URL(url).hostname !== expected ||
      expected === process.env.E2E_EXPECTED_DB_HOST || expected === process.env.SEED_EXPECTED_DB_HOST) {
    throw new Error("Destino no verificado");
  }
  const entries = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")).entries;
  const last = entries.at(-1);
  if (last.tag !== "0012_short_the_renegades") throw new Error("Historial local inesperado");
  const sql = neon(url);
  const rows = await sql.query("select created_at from drizzle.__drizzle_migrations order by created_at");
  const applied = rows.map(row => Number(row.created_at));
  const timestamps = entries.map(entry => entry.when);
  if (![timestamps.length - 1, timestamps.length].includes(applied.length) ||
      applied.some((time, i) => time !== timestamps[i])) throw new Error("Historial Production no alineado");
  const [state] = await sql.query("select to_regclass($1) is not null as present", ["public.friendships"]);
  if (state.present !== (applied.length === timestamps.length)) throw new Error("Tabla e historial no coinciden");
  console.log(applied.length === timestamps.length ? "0012 ya aplicada" : "Production verificada: solo 0012 pendiente");
} catch {
  console.error("Preflight fallido. No ejecutar la migracion.");
  process.exitCode = 1;
}
'@ | node --env-file-if-exists=.env.local --input-type=module -
  if ($LASTEXITCODE -ne 0) { throw 'Preflight fallido' }
  $env:DATABASE_URL = $env:FRIENDSHIPS_PROD_URL
  pnpm db:migrate
  if ($LASTEXITCODE -ne 0) { throw 'Migracion fallida: no activar Amigos' }
} finally {
  if ($null -eq $previousUrl) {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  } else {
    $env:DATABASE_URL = $previousUrl
  }
  Remove-Item Env:FRIENDSHIPS_PROD_URL -ErrorAction SilentlyContinue
}
```

Tras aplicar, volver a ejecutar el preflight de solo lectura (sin `pnpm db:migrate`) y verificar las restricciones de `friendships` en Neon. Si el historial no coincide exactamente, no cambiar la configuración de Vercel.

## Reversión

- Si el nuevo acceso causa una regresión, volver a `FRIENDSHIPS_ENABLED=false` y redesplegar. Los perfiles existentes dejan de consultar la tabla de amistades. El código desplegado anterior también puede restaurarse desde Vercel.
- Conservar la tabla y sus datos al desactivar: no ejecutar `DROP TABLE`, no editar migraciones aplicadas ni revertir datos de producción sin autorización independiente.
- No activar la funcionalidad si la migración, el despliegue o las comprobaciones previas no han terminado correctamente.
