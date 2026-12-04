import { describe, expect, it } from "vitest";
import { blocksToCsv, susToCsv, trialsToCsv } from "../study/csvExport.js";

describe("csvExport", () => {
  it("builds trials CSV with header, all fields, and quoted text including commas", () => {
    const csv = trialsToCsv([
      {
        participantId: "P01",
        device: "laptop",
        condition: "personalized, v1",
        lightingMode: "off",
        lightingCondition: "normal",
        block: 1,
        difficulty: "medium",
        D: 480,
        W: 48,
        trialIndex: 0,
        targetIndex: 0,
        startTime: 1000,
        endTime: 2200,
        MT: 1200,
        hit: true,
        endpointX: 500,
        endpointY: 160,
        endpointDeviation: 1.5,
        endpointOffset: -0.5,
        pointerMethod: "head",
        dwellMs: 950,
        settingsSnapshot: {
          alpha: 0.25,
          deadZone: 2,
          rangeYaw: 0.3,
          rangePitch: 0.3,
          dwellMs: 950,
        },
      },
    ]);

    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('"participantId"');
    expect(lines[0]).toContain('"settingsDwellMs"');
    expect(lines[1]).toContain('"P01"');
    expect(lines[1]).toContain('"personalized, v1"');
    expect(lines[1]).toContain(",true,");
  });

  it("builds blocks CSV and SUS CSV with expected headers and values", () => {
    const blocksCsv = blocksToCsv([
      {
        participantId: "P01",
        device: "phone",
        condition: "default",
        lightingMode: "off",
        lightingCondition: "normal",
        difficulty: "medium",
        D: 234,
        W: 23.4,
        n: 18,
        misses: 1,
        errorRate: 0.055,
        meanMT: 1400,
        meanWe: 20,
        meanIDe: 3.66,
        TP: 2.61,
      },
    ]);

    const blockLines = blocksCsv.split("\n");
    expect(blockLines).toHaveLength(2);
    expect(blockLines[0]).toContain('"TP"');
    expect(blockLines[1]).toContain('"phone"');
    expect(blockLines[1]).toContain("2.61");

    const susCsv = susToCsv([
      {
        participantId: "P01",
        device: "laptop",
        sus: 82.5,
        date: "2026-12-15",
      },
    ]);
    const susLines = susCsv.split("\n");
    expect(susLines).toHaveLength(2);
    expect(susLines[0]).toBe('"participantId","device","sus","date"');
    expect(susLines[1]).toBe('"P01","laptop",82.5,"2026-12-15"');
  });
});
