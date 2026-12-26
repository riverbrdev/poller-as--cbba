import { describe, expect, it } from "vitest";
import {
  COCHABAMBA_AREA,
  COCHABAMBA_CENTER,
  distanceInMeters,
  isInCochabamba,
  parseLocationInput,
} from "@/domain/restaurant/location";

const point = { latitude: -17.3763294, longitude: -66.1495292 };
const found = { kind: "coordinates", location: point };
const unreadable = { kind: "unreadable" };

describe("isInCochabamba", () => {
  it("incluye el centro y los bordes", () => {
    const { minLatitude, maxLatitude, minLongitude, maxLongitude } = COCHABAMBA_AREA;
    expect(isInCochabamba(COCHABAMBA_CENTER)).toBe(true);
    expect(isInCochabamba({ latitude: minLatitude, longitude: minLongitude })).toBe(true);
    expect(isInCochabamba({ latitude: maxLatitude, longitude: maxLongitude })).toBe(true);
  });

  it.each([
    ["La Paz", -16.4897, -68.1193],
    ["al norte", -17.27, -66.15],
    ["al sur", -17.51, -66.15],
    ["al oeste", -17.39, -66.36],
    ["al este", -17.39, -65.97],
    ["invertidas", -66.15, -17.39],
    ["NaN", Number.NaN, -66.15],
  ])("excluye %s", (_case, latitude, longitude) => {
    expect(isInCochabamba({ latitude, longitude })).toBe(false);
  });
});

describe("distanceInMeters", () => {
  it("es cero en el mismo punto", () => {
    expect(distanceInMeters(point, point)).toBe(0);
  });

  it("un grado de latitud mide unos 111 km", () => {
    const meters = distanceInMeters({ latitude: -17, longitude: -66 }, { latitude: -18, longitude: -66 });
    expect(meters).toBeCloseTo(111_195, -1);
  });

  it("es simétrica", () => {
    expect(distanceInMeters(point, COCHABAMBA_CENTER)).toBeCloseTo(distanceInMeters(COCHABAMBA_CENTER, point), 6);
  });
});

describe("parseLocationInput", () => {
  it.each([
    "-17.3763294, -66.1495292",
    "  -17.3763294,-66.1495292  ",
    "https://www.google.com/maps/search/?api=1&query=-17.3763294,-66.1495292",
    "https://maps.google.com/?q=-17.3763294%2C-66.1495292",
    "https://google.com/maps?q=-17.3763294,+-66.1495292",
    "https://www.google.com/maps/place/X/@-17.4,-66.2,15z/data=!8m2!3d-17.3763294!4d-66.1495292!16s",
  ])("lee %s", (text) => {
    expect(parseLocationInput(text)).toEqual(found);
  });

  it("reconoce un enlace corto, también con parámetros de compartir", () => {
    const short = { kind: "short_link", code: "YTtH4iUr_w-Z" };
    expect(parseLocationInput("https://maps.app.goo.gl/YTtH4iUr_w-Z")).toEqual(short);
    expect(parseLocationInput("https://maps.app.goo.gl/YTtH4iUr_w-Z?g_st=iw")).toEqual(short);
  });

  it.each([
    ["vacío", ""],
    ["texto", "Av. América"],
    ["NaN", "NaN, NaN"],
    ["coma decimal", "-17,37, -66,14"],
    ["fuera del área", "-16.4897, -68.1193"],
    ["enlace fuera del área", "https://www.google.com/maps?q=-16.4897,-68.1193"],
    ["solo @lat,lng", "https://www.google.com/maps/place/X/@-17.3763294,-66.1495292,17z"],
    ["!3d!4d fuera del área aunque q esté dentro", "https://www.google.com/maps?q=-17.37,-66.14#!3d-16.4!4d-68.1"],
    ["http", "http://www.google.com/maps?q=-17.3763294,-66.1495292"],
    ["host parecido", "https://google.com.malo.com/maps?q=-17.3763294,-66.1495292"],
    ["otro subdominio", "https://evil.google.com.co/maps?q=-17.3763294,-66.1495292"],
    ["usuario en la URL", "https://google.com@malo.com/maps?q=-17.3763294,-66.1495292"],
    ["puerto", "https://www.google.com:8443/maps?q=-17.3763294,-66.1495292"],
    ["enlace corto http", "http://maps.app.goo.gl/abc"],
    ["enlace corto sin código", "https://maps.app.goo.gl/"],
    ["enlace corto con ruta extra", "https://maps.app.goo.gl/abc/def"],
    ["host corto parecido", "https://maps.app.goo.gl.malo.com/abc"],
    ["demasiado largo", `https://www.google.com/maps?q=-17.3763294,-66.1495292&x=${"a".repeat(2000)}`],
  ])("rechaza %s", (_case, text) => {
    expect(parseLocationInput(text)).toEqual(unreadable);
  });
});
