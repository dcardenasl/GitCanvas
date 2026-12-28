// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `wdio.conf.ts` builds its fixture at import time, so it cannot be loaded here;
 * the test reads the source of `createFixtureRepository` instead.
 */
function fixtureCreationBody(): string {
  const source = readFileSync("wdio.conf.ts", "utf8");
  const start = source.indexOf("function createFixtureRepository(");
  expect(start).toBeGreaterThan(-1);
  const end = source.indexOf("\nfunction ", start + 1);
  return source.slice(start, end === -1 ? undefined : end);
}

describe("createFixtureRepository", () => {
  it("pins core.autocrlf to false right after init and before writing files", () => {
    const body = fixtureCreationBody();
    const init = body.indexOf('"init"');
    const pin = body.search(/git\(\s*"config",\s*"core\.autocrlf",\s*"false"/);
    const firstWrite = body.indexOf("writeFileSync");

    expect(init).toBeGreaterThan(-1);
    expect(pin).toBeGreaterThan(init);
    expect(firstWrite).toBeGreaterThan(pin);
  });
});
