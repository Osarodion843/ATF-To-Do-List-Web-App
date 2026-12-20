import { describe, expect, it } from "vitest";
import { filterHref, parseItemFilter } from "./item-filter";

describe("parseItemFilter", () => {
  it.each(["all", "open", "done"] as const)("accepts %s", (value) => {
    expect(parseItemFilter(value)).toBe(value);
  });

  it.each([undefined, "", "OPEN", "archived", ["open", "done"]])(
    "falls back to all for %j",
    (value) => {
      expect(parseItemFilter(value)).toBe("all");
    },
  );
});

describe("filterHref", () => {
  it("uses the plain list URL for all", () => {
    expect(filterHref("abc", "all")).toBe("/lists/abc");
  });

  it("adds the filter to the query otherwise", () => {
    expect(filterHref("abc", "done")).toBe("/lists/abc?filter=done");
  });
});
