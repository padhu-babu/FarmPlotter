import { describe, expect, it } from "vitest";
import { resolveApiBase } from "./farmClient";

describe("resolveApiBase", () => {
  it("defaults to relative /api/v1 when unset", () => {
    expect(resolveApiBase("")).toBe("/api/v1");
    expect(resolveApiBase(undefined)).toBe("/api/v1");
  });

  it("normalizes backend origins with or without /api/v1 suffix", () => {
    expect(resolveApiBase("https://api.example.com")).toBe(
      "https://api.example.com/api/v1"
    );
    expect(resolveApiBase("https://api.example.com/")).toBe(
      "https://api.example.com/api/v1"
    );
    expect(resolveApiBase("https://api.example.com/api")).toBe(
      "https://api.example.com/api/v1"
    );
    expect(resolveApiBase("https://api.example.com/api/v1/")).toBe(
      "https://api.example.com/api/v1"
    );
  });
});
