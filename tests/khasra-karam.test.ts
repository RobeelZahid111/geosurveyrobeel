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
const sideMeasurementsSource = surveyPage.match(
  /function khasraSideMeasurements\(geometry\) \{[\s\S]*?\n  \}/,
)?.[0];
const popupSource = surveyPage.match(
  /function popupHtml\(p\) \{[\s\S]*?\n  \}/,
)?.[0];

if (!conversionSource || !sideMeasurementsSource || !popupSource) {
  throw new Error("Khasra dimension calculation was not found.");
}

const metersToKarams = runInNewContext(`(${conversionSource})`) as (
  meters: number,
) => number;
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
const popupHtml = runInNewContext(`(${popupSource})`) as (
  properties: Record<string, unknown>,
) => string;

describe("khasra dimensions in karam", () => {
  test("5.5 feet is displayed as 1 karam", () => {
    expect(metersToKarams(5.5 * 0.3048)).toBeCloseTo(1, 10);
  });

  test("11 feet is displayed as 2 karam", () => {
    expect(metersToKarams(11 * 0.3048)).toBeCloseTo(2, 10);
  });

  test("keeps side dimensions out of the regular parcel popup", () => {
    const html = popupHtml({ Khasra_ID: "30/7", Khewat_ID: "12" });

    expect(html).toContain("30/7");
    expect(html).not.toContain("Dimensions");
    expect(html).not.toContain("Total boundary");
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