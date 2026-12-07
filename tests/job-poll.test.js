const test = require("node:test");
const assert = require("node:assert/strict");
const fx = require("./fixtures/job-envelopes.json");

const { AlterLab } = require("../dist/nodes/AlterLab/AlterLab.node.js");
const { classifyJobPoll, describeRateLimit } = require("../dist/nodes/AlterLab/job.js");

function makeContext(responses) {
  const calls = [];
  const queue = [...responses];
  return {
    calls,
    context: {
      getInputData: () => [{}],
      getNodeParameter(name, _i, d) {
        const p = {
          resource: "scrape",
          operation: "scrape",
          url: "https://example.com",
          mode: "auto",
          outputOptions: { timeout: 1 },
        };
        return Object.prototype.hasOwnProperty.call(p, name) ? p[name] : d;
      },
      async getCredentials(name) {
        if (name === "alterLabOAuth2Api") throw new Error("not configured");
        return {};
      },
      getNode: () => ({ type: "n8n-nodes-alterlab.alterLab" }),
      continueOnFail: () => false,
      helpers: {
        async httpRequestWithAuthentication(authName, options) {
          calls.push({ authName, options });
          return queue.shift() ?? { statusCode: 200, body: fx.queued };
        },
      },
    },
  };
}

async function run(responses) {
  const { context, calls } = makeContext(responses);
  const orig = global.setTimeout;
  global.setTimeout = (cb, _d, ...a) => orig(cb, 0, ...a);
  try {
    const out = await new AlterLab().execute.call(context);
    return { calls, items: out[0].map((i) => i.json) };
  } finally {
    global.setTimeout = orig;
  }
}

const accepted = { statusCode: 202, body: { job_id: "j1", status: "queued" } };
const http = (body, statusCode = 200, headers = {}) => ({ statusCode, body, headers });

test("classifyJobPoll: nested envelope states", () => {
  assert.equal(classifyJobPoll(fx.queued).state, "pending");
  const s = classifyJobPoll(fx.succeeded);
  assert.equal(s.state, "succeeded");
  assert.equal(s.result.status_code, 200);
  const f = classifyJobPoll(fx.failed);
  assert.equal(f.state, "failed");
  assert.equal(f.failure.message, "Target blocked all tiers");
  assert.equal(f.failure.charged, false);
  assert.match(f.failure.description, /Next step: Retry with a higher tier/);
  assert.equal(classifyJobPoll(fx.cancelled).state, "failed");
  assert.equal(classifyJobPoll({ status: "rejected", error: "no" }).state, "failed");
});

test("succeeded job (no top-level status_code) returns flattened result", async () => {
  const { items, calls } = await run([accepted, http(fx.queued), http(fx.succeeded)]);
  assert.equal(calls.length, 3);
  assert.equal(items[0].statusCode, 200);
  assert.equal(items[0].title, "Example Domain");
  assert.equal(items[0].markdown, "# Example Domain");
});

test("failed job (HTTP 200, status:failed) raises typed error immediately", async () => {
  await assert.rejects(
    () => run([accepted, http(fx.failed)]),
    (err) => {
      assert.match(err.message, /failed: Target blocked all tiers/);
      assert.doesNotMatch(err.message, /timed out/);
      assert.match(err.description, /Next step: Retry with a higher tier/);
      assert.match(err.description, /Charged: no/);
      return true;
    },
  );
});

test("cancelled job raises typed error, not a timeout", async () => {
  await assert.rejects(
    () => run([accepted, http(fx.cancelled)]),
    (err) => /cancelled: Job cancelled by user/.test(err.message),
  );
});

test("poll 429 with Retry-After waits and continues", async () => {
  const { items } = await run([
    accepted,
    http(fx.rate_limit_429, 429, { "retry-after": "1" }),
    http(fx.succeeded),
  ]);
  assert.equal(items[0].statusCode, 200);
});

test("429 error prints scope, limit and retry_after_seconds", async () => {
  assert.match(
    describeRateLimit(fx.rate_limit_429),
    /scope: api_key.*limit: 60\/minute.*retry_after_seconds: 12/,
  );
  await assert.rejects(
    () => run([http(fx.rate_limit_429, 429)]),
    (err) => {
      assert.doesNotMatch(String(err.description), /\[object Object\]/);
      assert.match(err.description, /scope: api_key/);
      assert.match(err.description, /retry_after_seconds: 12/);
      return true;
    },
  );
});

// ---- Recorded production envelopes (2026-12-07) ----
const rec = require("./fixtures/recorded-job-envelopes.json");
const recAccepted = { statusCode: 202, body: rec.accepted_202 };

test("recorded: real succeeded envelope returns flattened result", async () => {
  assert.equal(classifyJobPoll(rec.succeeded).state, "succeeded");
  const { items } = await run([recAccepted, http(rec.succeeded)]);
  assert.equal(items[0].statusCode, rec.succeeded.result.status_code);
});

test("recorded: real failed envelope (HTTP 200, status:failed) raises typed error with next_action", async () => {
  const c = classifyJobPoll(rec.failed_challenge);
  assert.equal(c.state, "failed");
  await assert.rejects(
    () => run([recAccepted, http(rec.failed_challenge)]),
    (err) => {
      assert.doesNotMatch(err.message, /timed out/);
      assert.match(err.message, /The site challenged this attempt/);
      assert.match(String(err.description), /Charged: no/);
      assert.doesNotMatch(String(err.description), /\[object Object\]/);
      return true;
    },
  );
});
