import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "bun:test";

const surveyPage = readFileSync(
  new URL("../public/survey/index.html", import.meta.url),
  "utf8",
);
const conversionSource = surveyPage.match(
  /function metersToKarams\(meters\) \{[\s\S]*?\n  \}/,
)?.[0];
const dimensionsSource = surveyPage.match(
  /function khasraDimensionsHtml\(geometry\) \{[\s\S]*?\n  \}/,
)?.[0];
const sideMeasurementsSource = surveyPage.match(
  /function khasraSideMeasurements\(geometry\) \{[\s\S]*?\n  \}/,
)?.[0];

if (!conversionSource || !dimensionsSource || !sideMeasurementsSource) {
  throw new Error("Khasra dimension calculation was not found.");
}

const metersToKarams = runInNewContext(`(${conversionSource})`) as (
  meters: number,
) => number;
const khasraDimensionsHtml = runInNewContext(
  `((map, L) => { ${conversionSource}; ${sideMeasurementsSource}; ${dimensionsSource}; return khasraDimensionsHtml; })(map, L)`,
  {
    map: { distance: () => 1.6764 },
    L: { latLng: (lat: number, lng: number) => ({ lat, lng }) },
  },
) as (geometry: unknown) => string;
const khasraSideMeasurements = runInNewContext(
  `((map, L) => { ${conversionSource}; ${sideMeasurementsSource}; return khasraSideMeasurements; })(map, L)`,
  {
    map: { distance: () => 1.6764 },
    L: { latLng: (lat: number, lng: number) => ({ lat, lng }) },
  },
) as (geometry: unknown) => Array<{
  midpoint: { lat: number; lng: number };
  meters: number;
  karams: number;
}>;

describe("khasra dimensions in karam", () => {
  test("5.5 feet is displayed as 1 karam", () => {
    expect(metersToKarams(5.5 * 0.3048)).toBeCloseTo(1, 10);
  });

  test("11 feet is displayed as 2 karam", () => {
    expect(metersToKarams(11 * 0.3048)).toBeCloseTo(2, 10);
  });

  test("shows each parcel boundary side and its total in karam", () => {
    const html = khasraDimensionsHtml({
      type: "Polygon",
      coordinates: [[[0, 0], [1, 0], [0, 1], [0, 0]]],
    });

    expect(html).toContain("Side 1: 1.00 karam");
    expect(html).toContain("Side 3: 1.00 karam");
    expect(html).toContain("Total boundary:</b> 3.00 karam");
  });

  test("creates one karam measurement positioned at every parcel side midpoint", () => {
    const sides = khasraSideMeasurements({
      type: "Polygon",
      coordinates: [[[0, 0], [1, 0], [0, 1], [0, 0]]],
    });

    expect(sides).toHaveLength(3);
    expect(sides[0]?.midpoint).toEqual({ lat: 0, lng: 0.5 });
    expect(sides[0]?.meters).toBe(1.6764);
    expect(sides[0]?.karams).toBeCloseTo(1, 10);
  });
});