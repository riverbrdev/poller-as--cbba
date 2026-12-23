import { describe, expect, it } from "vitest";
import { assertSafeE2eDatabase } from "../e2e/db-guard";

const HOST = "ep-dev-123.us-east-2.aws.neon.tech";
const URL_WITH_CREDENTIALS = `postgresql://fake_user:fake_secret_pw@${HOST}/db?sslmode=require`;

function messageOf(fn: () => void): string {
  try {
    fn();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("Se esperaba que la guarda fallara");
}

describe("assertSafeE2eDatabase", () => {
  it("acepta cuando el host coincide", () => {
    expect(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, HOST)).not.toThrow();
  });

  it("acepta aunque cambien las mayúsculas", () => {
    expect(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, HOST.toUpperCase())).not.toThrow();
  });

  it("falla si el host es distinto", () => {
    expect(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, "ep-prod-999.neon.tech")).toThrow(/no coincide/);
  });

  it("no acepta un host que solo contiene al esperado", () => {
    expect(() => assertSafeE2eDatabase(`postgresql://u:p@x${HOST}/db`, HOST)).toThrow();
  });

  it("falla si falta el host esperado", () => {
    expect(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, undefined)).toThrow(/E2E_EXPECTED_DB_HOST/);
    expect(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, "  ")).toThrow(/E2E_EXPECTED_DB_HOST/);
  });

  it("falla si falta DATABASE_URL", () => {
    expect(() => assertSafeE2eDatabase(undefined, HOST)).toThrow(/DATABASE_URL/);
    expect(() => assertSafeE2eDatabase("", HOST)).toThrow(/DATABASE_URL/);
  });

  it("falla si la URL es inválida", () => {
    expect(() => assertSafeE2eDatabase("esto no es una url", HOST)).toThrow(/no es una URL válida/);
  });

  it("nunca filtra usuario, contraseña ni la URL en el mensaje", () => {
    const messages = [
      messageOf(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, "otro-host.neon.tech")),
      messageOf(() => assertSafeE2eDatabase(URL_WITH_CREDENTIALS, undefined)),
      messageOf(() => assertSafeE2eDatabase("postgresql://fake_user:fake_secret_pw@", HOST)),
    ];
    for (const message of messages) {
      expect(message).not.toContain("fake_secret_pw");
      expect(message).not.toContain("fake_user");
      expect(message).not.toContain(URL_WITH_CREDENTIALS);
    }
  });
});
