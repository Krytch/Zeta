import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";

const projectId = "demo-cp-learning";
const firestorePort = Number(process.env.FIRESTORE_EMULATOR_PORT ?? 8081);
const functionsHost = process.env.FUNCTIONS_EMULATOR_HOST ?? "127.0.0.1:5002";
const authHost = process.env.AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const functionUrl = `http://${functionsHost}/${projectId}/us-central1/syncOutbox`;
const authUrl = `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`;

let testEnv;
let session;

function operation(overrides) {
  return {
    id: "op-default",
    entityId: "entity-default",
    entityType: "settings",
    opType: "update",
    payload: {},
    policy: "field-level-lww",
    idempotencyKey: "entity-default:1:update",
    version: 1,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

async function callSync(operations, { token = session.idToken, uid = session.uid } = {}) {
  const response = await fetch(functionUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ operations, uid }),
  });
  return { status: response.status, body: await response.json() };
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: firestorePort },
  });
  const response = await fetch(authUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `student-${Date.now()}@example.com`,
      password: "testing123",
      returnSecureToken: true,
    }),
  });
  if (response.status !== 200)
    throw new Error(`Auth emulator sign-up failed: ${await response.text()}`);
  const payload = await response.json();
  session = { idToken: payload.idToken, uid: payload.localId };
});

after(async () => {
  await testEnv?.cleanup();
});

describe("syncOutbox Cloud Function (real emulator)", () => {
  it("rejects missing or mismatched identity", async () => {
    const missing = await callSync([operation({ id: "op-auth" })], { token: "" });
    assert.equal(missing.status, 401);
    const mismatch = await callSync([operation({ id: "op-auth-2" })], { uid: "someone-else" });
    assert.equal(mismatch.status, 403);
  });

  it("applies field-level LWW and acknowledges duplicate delivery", async () => {
    const op = operation({
      id: "op-theme-1",
      entityId: "theme",
      payload: { key: "theme", fields: { value: "dark" } },
      idempotencyKey: "theme:1:update",
    });
    const first = await callSync([op]);
    assert.equal(first.status, 200);
    assert.deepEqual(first.body.accepted, ["op-theme-1"]);

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const doc = await context.firestore().doc(`users/${session.uid}/settings/theme`).get();
      assert.equal(doc.get("value"), "dark");
      assert.equal(doc.get("fieldVersions").value, 1);
      const ledgerId = `${session.uid}:theme:1:update`.replace(/[^\w.-]/g, "_");
      const ledger = await context.firestore().doc(`outboxProcessed/${ledgerId}`).get();
      assert.equal(ledger.exists, true);
    });

    const duplicate = await callSync([
      { ...op, payload: { key: "theme", fields: { value: "light" } } },
    ]);
    assert.deepEqual(duplicate.body.accepted, ["op-theme-1"]);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const doc = await context.firestore().doc(`users/${session.uid}/settings/theme`).get();
      assert.equal(doc.get("value"), "dark");
    });
  });

  it("reports version conflicts and accepts a newer version", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc(`users/${session.uid}/notes/n1`).set({ version: 7 });
    });
    const stale = operation({
      id: "op-note-3",
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "cũ" },
      policy: "versioned-conflict",
      idempotencyKey: "n1:3:update",
      version: 3,
    });
    const rejected = await callSync([stale]);
    assert.deepEqual(rejected.body.accepted, []);
    assert.match(rejected.body.rejected[0].error, /version conflict \(local=3, server=7\)/);

    const fresh = operation({
      id: "op-note-8",
      entityId: "n1",
      entityType: "note",
      opType: "update",
      payload: { title: "mới" },
      policy: "versioned-conflict",
      idempotencyKey: "n1:8:update",
      version: 8,
    });
    const accepted = await callSync([fresh]);
    assert.deepEqual(accepted.body.accepted, ["op-note-8"]);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const doc = await context.firestore().doc(`users/${session.uid}/notes/n1`).get();
      assert.equal(doc.get("version"), 8);
      assert.equal(doc.get("title"), "mới");
    });
  });

  it("keeps submissions immutable", async () => {
    const first = operation({
      id: "op-submission-1",
      entityId: "sub-1",
      entityType: "submission",
      opType: "create",
      payload: { verdict: "AC" },
      policy: "immutable",
      idempotencyKey: "sub-1:1:create",
    });
    assert.deepEqual((await callSync([first])).body.accepted, ["op-submission-1"]);
    const second = operation({
      id: "op-submission-2",
      entityId: "sub-1",
      entityType: "submission",
      opType: "create",
      payload: { verdict: "WA" },
      policy: "immutable",
      idempotencyKey: "sub-1:2:create",
      version: 2,
    });
    const rejected = await callSync([second]);
    assert.match(rejected.body.rejected[0].error, /immutable submission already exists/);
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const doc = await context.firestore().doc("submissions/sub-1").get();
      assert.equal(doc.get("verdict"), "AC");
    });
  });

  it("caps the batch at 500 operations", async () => {
    const operations = Array.from({ length: 501 }, (_, index) =>
      operation({
        id: `op-bulk-${index}`,
        entityId: `bulk-${index}`,
        idempotencyKey: `bulk-${index}:1:update`,
        payload: { key: `bulk-${index}`, fields: { value: index } },
      }),
    );
    const result = await callSync(operations);
    assert.equal(result.body.accepted.length, 500);
    assert.equal(result.body.accepted[0], "op-bulk-0");
    assert.ok(!result.body.accepted.includes("op-bulk-500"));
  });
});
