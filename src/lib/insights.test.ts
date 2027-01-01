import { describe, expect, it } from "vitest";
import { sanitizeInsightsEvent, sanitizeInsightsUrl } from "./insights";

describe("insights URL sanitizer", () => {
  it("redacts room codes in both locales", () => {
    expect(sanitizeInsightsUrl("https://preskoki.com/en/table/ABCDE")).toBe(
      "https://preskoki.com/en/table/[code]",
    );
    expect(sanitizeInsightsUrl("https://preskoki.com/fr/table/ZWXYZ/")).toBe(
      "https://preskoki.com/fr/table/[code]/",
    );
  });

  it("keeps locale pages and query strings intact", () => {
    expect(sanitizeInsightsUrl("https://preskoki.com/fr?ref=party")).toBe(
      "https://preskoki.com/fr?ref=party",
    );
    expect(
      sanitizeInsightsUrl("https://preskoki.com/en/table/ABCDE?ref=invite"),
    ).toBe("https://preskoki.com/en/table/[code]?ref=invite");
  });

  it("returns malformed URLs unchanged", () => {
    expect(sanitizeInsightsUrl("not a url")).toBe("not a url");
  });

  it("sanitizes event objects without dropping their other fields", () => {
    expect(
      sanitizeInsightsEvent({
        type: "pageview",
        url: "https://preskoki.com/en/table/ABCDE",
      }),
    ).toEqual({
      type: "pageview",
      url: "https://preskoki.com/en/table/[code]",
    });
  });
});
