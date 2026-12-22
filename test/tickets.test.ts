import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";
import { sign, verify } from "../lib/backendLink";
import { webhookName } from "../lib/webhookName";

const headers = (ts: string, signature: string) => ({ "x-freyr-timestamp": ts, "x-freyr-signature": signature });

test("a signed call is accepted; a changed, stale or unsigned one is not", () => {
    const ts = String(Date.now());
    const good = headers(ts, sign("s", ts, "POST", "/a", "{}"));
    assert.equal(verify("s", good, "POST", "/a", "{}"), true);
    assert.equal(verify("s", good, "POST", "/a", '{"x":1}'), false);
    assert.equal(verify("s", good, "POST", "/b", "{}"), false);
    assert.equal(verify("other", good, "POST", "/a", "{}"), false);
    assert.equal(verify("s", good, "POST", "/a", "{}", Date.now() + 10 * 60 * 1000), false);
    assert.equal(verify("s", {}, "POST", "/a", "{}"), false);
    assert.equal(verify("", good, "POST", "/a", "{}"), false);
});

test("webhook names Discord would refuse are cleaned", () => {
    assert.equal(webhookName("DiscordFan"), "Fan");
    assert.equal(webhookName("everyone"), "FreyrAds user");
    assert.equal(webhookName("clyde"), "FreyrAds user");
    assert.equal(webhookName("sam"), "sam");
});

test("config.js converts to .env without printing values", () => {
    const script = path.join(__dirname, "..", "scripts", "config-to-env.mjs");
    for (const source of ['export default { token: "secret-value", testers: ["1","2"] }', 'module.exports = { token: "secret-value", testers: ["1","2"] }']) {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cfg-"));
        fs.writeFileSync(path.join(dir, "config.js"), source);
        const out = execFileSync("node", [script, dir], { encoding: "utf8" });
        assert.ok(!out.includes("secret-value"));
        assert.equal(fs.readFileSync(path.join(dir, ".env"), "utf8"), 'TOKEN="secret-value"\nTESTERS="1,2"\n');
        fs.rmSync(dir, { recursive: true });
    }
});
