const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { AlterLab } = require("../dist/nodes/AlterLab/AlterLab.node.js");
const { AlterLabApi } = require("../dist/credentials/AlterLabApi.credentials.js");
const { AlterLabOAuth2Api } = require("../dist/credentials/AlterLabOAuth2Api.credentials.js");
const pkg = require("../package.json");

const root = path.join(__dirname, "..");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

test("nothing shipped or documented links to the dead app.alterlab.io host", () => {
  const files = [
    ...walk(path.join(root, "dist")),
    path.join(root, "README.md"),
    path.join(root, "CONTRIBUTING.md"),
  ].filter((f) => /\.(js|json|md)$/.test(f));
  for (const file of files) {
    assert.ok(!fs.readFileSync(file, "utf8").includes("app.alterlab.io"), file);
  }
});

test("both credential tests identify themselves with X-AlterLab-Source", () => {
  for (const Cred of [AlterLabApi, AlterLabOAuth2Api]) {
    assert.deepEqual(new Cred().test.request.headers, {
      "X-AlterLab-Source": `n8n-node/${pkg.version}`,
    });
  }
});

test("the API key help links to tagged sign-up and keys pages", () => {
  const help = new AlterLabApi().properties.find((p) => p.name === "apiKey").description;
  const tags = "utm_source=n8n&utm_medium=integration&utm_campaign=credential_api_key";
  assert.ok(help.includes(`https://alterlab.io/signup?callbackUrl=%2Fdashboard%2Fkeys&${tags}`));
  assert.ok(help.includes(`https://alterlab.io/dashboard/keys?${tags}`));
});

test("the sign-up link is visible in the API key credential, not only in a tooltip", () => {
  const notice = new AlterLabApi().properties.find((p) => p.type === "notice");
  assert.ok(notice.displayName.includes("https://alterlab.io/signup?callbackUrl=%2Fdashboard%2Fkeys&utm_source=n8n&utm_medium=integration&utm_campaign=credential_api_key"));
});

test("the OAuth notice names n8n's Connect button and allows a local n8n", () => {
  const notice = new AlterLabOAuth2Api().properties.find((p) => p.type === "notice");
  assert.match(notice.displayName, /Click Connect:/);
  assert.match(notice.displayName, /HTTPS, or on http:\/\/localhost/);
});

function context({ statusCode = 200, body = {}, noCredential = false }) {
  return {
    getInputData: () => [{}],
    getNodeParameter: (name, _i, fallback) =>
      ({ resource: "account", accountOperation: "getBalance" })[name] ?? fallback,
    async getCredentials(name) {
      if (noCredential || name === "alterLabOAuth2Api") {
        throw new Error("Node does not have any credentials set");
      }
      return {};
    },
    getNode: () => ({ type: "n8n-nodes-alterlab.alterLab" }),
    continueOnFail: () => false,
    helpers: {
      async httpRequestWithAuthentication() {
        return { statusCode, body };
      },
    },
  };
}

async function failure(options) {
  try {
    await new AlterLab().execute.call(context(options));
  } catch (error) {
    return error;
  }
  assert.fail("expected the node to fail");
}

test("errors link to the page that fixes them, tagged by placement", async () => {
  const cases = [
    [{ noCredential: true }, "https://alterlab.io/signup?", "error_no_credential"],
    [{ statusCode: 401, body: { detail: "Invalid API key" } }, "https://alterlab.io/dashboard/keys?", "error_401"],
    [{ statusCode: 402, body: { detail: "Insufficient balance" } }, "https://alterlab.io/dashboard/billing?", "error_402"],
    [{ statusCode: 403, body: "<!DOCTYPE html><title>Attention Required!</title>" }, "https://alterlab.io/dashboard/keys?", "error_403"],
  ];
  for (const [options, page, placement] of cases) {
    const { description } = await failure(options);
    assert.ok(description.includes(page), `${placement}: ${description}`);
    assert.ok(description.includes(`utm_source=n8n&utm_medium=integration&utm_campaign=${placement}`), description);
  }
});
