import { describe, expect, it } from "vitest";
import { clusterPoints, framingPoints, splitZoom } from "@/components/map/map-cluster";

const point = (id: string, latitude: number, longitude: number, priority = 1) => ({
  id,
  location: { latitude, longitude },
  priority,
});

const a = point("a", -17.39, -66.156);
const b = point("b", -17.3903, -66.156, 3); // a unos 33 m de "a"
const far = point("far", -17.37, -66.156);
// A unos 6 m entre sí, como dos locales del mismo patio.
const twinA = point("twin-a", -17.38, -66.15);
const twinB = point("twin-b", -17.380054, -66.15);

const ids = (clusters: ReturnType<typeof clusterPoints>) =>
  clusters.map((cluster) => cluster.members.map((member) => member.id).sort());

describe("clusterPoints", () => {
  it("junta los que se taparían y deja solos a los demás", () => {
    expect(ids(clusterPoints([a, b, far], 12.5, 44))).toEqual([["a", "b"], ["far"]]);
  });

  it("al acercar los separa", () => {
    expect(clusterPoints([a, b, far], 18, 44)).toHaveLength(3);
  });

  it("el ancla es el de mayor prioridad, sin importar el orden de entrada", () => {
    expect(clusterPoints([a, b], 12.5, 44)[0]!.anchor.id).toBe("b");
    expect(clusterPoints([b, a], 12.5, 44)[0]!.anchor.id).toBe("b");
  });

  it("no encadena: un punto lejos del ancla abre otro grupo", () => {
    // A zoom 15, 0.0006° de latitud son unos 29 px.
    const chain = [point("1", -17.39, -66.156), point("2", -17.3906, -66.156), point("3", -17.3912, -66.156)];
    expect(ids(clusterPoints(chain, 15, 44))).toEqual([["1", "2"], ["3"]]);
  });

  it("sin puntos no hay grupos", () => {
    expect(clusterPoints([], 12, 44)).toEqual([]);
  });
});

describe("splitZoom", () => {
  it("desde ese zoom el grupo se separa", () => {
    const zoom = splitZoom([a.location, b.location], 44);
    expect(clusterPoints([a, b], zoom - 0.1, 44)).toHaveLength(1);
    expect(clusterPoints([a, b], zoom + 0.1, 44)).toHaveLength(2);
  });

  it("dos locales a 6 m no se separan ni al zoom 18", () => {
    expect(splitZoom([twinA.location, twinB.location], 44)).toBeGreaterThan(18);
  });

  it("en el mismo punto no se separan nunca", () => {
    expect(splitZoom([a.location, a.location], 44)).toBe(Infinity);
  });
});

describe("framingPoints", () => {
  const city = [a.location, b.location, far.location];

  it("deja fuera del encuadre un local muy alejado", () => {
    expect(framingPoints([...city, { latitude: -17.4, longitude: -66.3 }])).toEqual(city);
  });

  it("si la mitad está lejos, encuadra todos", () => {
    const split = [a.location, { latitude: -17.39, longitude: -66.3 }];
    expect(framingPoints(split)).toEqual(split);
  });

  it("sin puntos no encuadra nada", () => {
    expect(framingPoints([])).toEqual([]);
  });
});
