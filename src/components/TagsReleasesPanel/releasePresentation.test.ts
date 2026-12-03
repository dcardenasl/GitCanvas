import { describe, expect, it } from "vitest";

import type { ReleaseListEntryIpc } from "../../bindings";
import {
  formatReleaseDate,
  latestStableReleaseId,
  releaseSourceLabel,
} from "./releasePresentation";

function release(
  id: string,
  publishedAt: string | null,
  prerelease = false,
): ReleaseListEntryIpc {
  return {
    kind: "release",
    release: {
      id,
      tag_name: `v${id}`,
      name: null,
      notes: "",
      html_url: `https://github.com/example/project/releases/tag/v${id}`,
      prerelease,
      published_at: publishedAt,
      upcoming: false,
    },
    local_tag: null,
  };
}

describe("release presentation", () => {
  it("chooses the newest dated stable release and keeps the first on a tie", () => {
    expect(
      latestStableReleaseId([
        release("old", "2025-11-01T00:00:00Z"),
        release("prerelease", "2027-01-01T00:00:00Z", true),
        release("undated", null),
        release("invalid", "not-a-date"),
        release("newest", "2026-11-01T00:00:00Z"),
        release("tie", "2026-11-01T00:00:00Z"),
      ]),
    ).toBe("newest");
  });

  it("does not choose an upcoming release as the latest published release", () => {
    const upcoming = release("upcoming", "2027-01-01T00:00:00Z");
    if (upcoming.kind !== "release") throw new Error("release fixture changed");
    const entries = [
      { ...upcoming, release: { ...upcoming.release, upcoming: true } },
      release("published", "2026-11-01T00:00:00Z"),
    ];
    expect(latestStableReleaseId(entries)).toBe("published");
  });

  it("labels the provider with its repository path", () => {
    expect(
      releaseSourceLabel({ gitlab: { path: "Group/Subgroup/Project" } }),
    ).toBe("GitLab · Group/Subgroup/Project");
  });

  it("does not invent a latest release for empty, undated, or prerelease-only lists", () => {
    expect(latestStableReleaseId([])).toBeNull();
    expect(
      latestStableReleaseId([
        release("undated", null),
        release("invalid", "not-a-date"),
        release("prerelease", "2027-01-01T00:00:00Z", true),
      ]),
    ).toBeNull();
  });

  it("keeps invalid publication dates readable rather than displaying Invalid Date", () => {
    expect(formatReleaseDate("not-a-date", "en")).toBe("not-a-date");
    expect(formatReleaseDate("99999999999999999", "en")).toBe(
      "99999999999999999",
    );
  });

  it("formats Unix epoch seconds strings used by release cache and rate-limit metadata", () => {
    const formatted = formatReleaseDate("1795497990", "en");
    expect(formatted).not.toBe("1795497990");
    expect(formatted).not.toContain("Invalid Date");
    expect(formatted).toContain("2026");
  });
});
