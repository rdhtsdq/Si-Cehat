import { describe, expect, it } from "bun:test";
import {
  createActivitySchema,
  summarizeActivities,
} from "../routes/parent.routes";

describe("Child-logged activity validation & summary", () => {
  it("accepts durationMinutes: 0 and loggedBy: 'child'", () => {
    const parsed = createActivitySchema.safeParse({
      childId: "child-1",
      title: "Minum Air Putih",
      category: "Hidrasi Sehat",
      durationMinutes: 0,
      loggedBy: "child",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.durationMinutes).toBe(0);
      expect(parsed.data.loggedBy).toBe("child");
    }
  });

  it("defaults loggedBy to 'parent' and durationMinutes to 0 when omitted", () => {
    const parsed = createActivitySchema.safeParse({
      childId: "child-1",
      title: "Makan Sayur Bayam",
      category: "Gizi Seimbang",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.loggedBy).toBe("parent");
      expect(parsed.data.durationMinutes).toBe(0);
    }
  });

  it("rejects invalid loggedBy values", () => {
    const parsed = createActivitySchema.safeParse({
      childId: "child-1",
      title: "Main Bola",
      loggedBy: "unknown",
    });

    expect(parsed.success).toBe(false);
  });

  it("computes childLoggedCount and sums totalMinutes only for Aktivitas Fisik", () => {
    const summary = summarizeActivities(
      [
        {
          category: "Aktivitas Fisik",
          durationMinutes: 35,
          loggedBy: "child",
        },
        {
          category: "Hidrasi Sehat",
          durationMinutes: 0,
          loggedBy: "child",
        },
        {
          category: "Istirahat",
          durationMinutes: 60,
          loggedBy: "parent",
        },
      ],
      5
    );

    expect(summary).toEqual({
      totalMinutes: 35,
      targetMinutes: 60,
      waterGlasses: 5,
      status: "Cukup Aktif",
      percentage: 58,
      childLoggedCount: 2,
    });
  });
});
