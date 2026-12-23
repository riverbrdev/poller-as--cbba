import { assertSafeE2eEnvironment } from "./db-guard";
import { deleteE2eUsers } from "./helpers";

/**
 * Deja la base sin usuarios de prueba antes y después de cada corrida, pasen o fallen las pruebas.
 * La limpieza inicial recoge lo que haya dejado una corrida cortada a la mitad (Ctrl+C, caída).
 */
export default async function globalSetup() {
  // Guarda dura: antes de cualquier consulta, confirma que la base es la esperada (rama dev).
  assertSafeE2eEnvironment();
  await deleteE2eUsers();
  // Playwright ejecuta la función devuelta al terminar todas las pruebas.
  return deleteE2eUsers;
}
