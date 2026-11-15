import { beforeEach, describe, expect, it } from "bun:test";
import {
  checkDailyQuota,
  resetDailyQuotaForTests,
} from "../services/chat-quota";

describe("checkDailyQuota", () => {
  beforeEach(() => {
    resetDailyQuotaForTests();
  });

  it("allows requests up to the limit and blocks the next one", () => {
    const now = new Date(2026, 10, 15, 10, 0, 0).getTime();

    for (let i = 1; i <= 3; i += 1) {
      const result = checkDailyQuota("user:abc", 3, now);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(3 - i);
    }

    const blocked = checkDailyQuota("user:abc", 3, now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("tracks identities independently", () => {
    const now = Date.now();
    expect(checkDailyQuota("user:a", 1, now).allowed).toBe(true);
    expect(checkDailyQuota("user:a", 1, now).allowed).toBe(false);
    expect(checkDailyQuota("user:b", 1, now).allowed).toBe(true);
  });

  it("resets after midnight", () => {
    const day = new Date(2026, 10, 15, 23, 0, 0).getTime();
    expect(checkDailyQuota("ip:1.2.3.4", 1, day).allowed).toBe(true);
    expect(checkDailyQuota("ip:1.2.3.4", 1, day).allowed).toBe(false);

    const nextDay = new Date(2026, 10, 16, 0, 5, 0).getTime();
    const fresh = checkDailyQuota("ip:1.2.3.4", 1, nextDay);
    expect(fresh.allowed).toBe(true);
    expect(fresh.remaining).toBe(0);
  });
});
