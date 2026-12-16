import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LiveStreams } from "../src/services/live-streams.js";

describe("live streams", () => {
  it("redeems a token once, only for its camera", () => {
    const live = new LiveStreams(1);
    const first = live.issue("cam-1").token;
    assert.equal(live.redeem(first, "cam-1"), true);
    assert.equal(live.redeem(first, "cam-1"), false);

    const second = live.issue("cam-1").token;
    assert.equal(live.redeem(second, "cam-2"), false);
    assert.equal(live.redeem(second, "cam-1"), false);
    assert.equal(live.redeem(undefined, "cam-1"), false);
  });

  it("caps concurrent streams and frees a slot once on release", () => {
    const live = new LiveStreams(1);
    const release = live.acquire();
    assert.ok(release);
    assert.equal(live.full, true);
    assert.equal(live.acquire(), null);
    release();
    release();
    assert.equal(live.full, false);
    assert.ok(live.acquire());
    assert.equal(live.acquire(), null);
  });
});
