import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LoginLimit } from "../src/services/login-limit.js";

const MIN = 60_000;

describe("login limit", () => {
  it("blocks a client after 5 failures until the window passes", () => {
    const limit = new LoginLimit();
    for (let i = 0; i < 4; i++) limit.fail("a", i * MIN);
    assert.equal(limit.retryAfterS("a", 4 * MIN), null);
    limit.fail("a", 4 * MIN);
    assert.equal(limit.retryAfterS("a", 4 * MIN), 11 * 60);
    assert.equal(limit.retryAfterS("b", 4 * MIN), null);
    assert.equal(limit.retryAfterS("a", 15 * MIN + 1), null);
  });

  it("clears a client's failures when it signs in", () => {
    const limit = new LoginLimit();
    for (let i = 0; i < 4; i++) limit.fail("a", 0);
    limit.succeed("a");
    limit.fail("a", 0);
    assert.equal(limit.retryAfterS("a", 0), null);
  });

  it("blocks everyone after 50 failures across clients", () => {
    const limit = new LoginLimit();
    for (let i = 0; i < 50; i++) limit.fail(`client-${i}`, 0);
    assert.equal(limit.retryAfterS("fresh", 0), 15 * 60);
  });
});
