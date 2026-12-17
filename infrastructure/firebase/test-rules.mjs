import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";

const here = dirname(fileURLToPath(import.meta.url));
let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-cp-learning",
    database: {
      host: "127.0.0.1",
      port: Number(process.env.FIREBASE_DATABASE_EMULATOR_PORT ?? 9000),
      rules: readFileSync(resolve(here, "database.rules.json"), "utf8"),
    },
    firestore: {
      host: "127.0.0.1",
      port: Number(process.env.FIRESTORE_EMULATOR_PORT ?? 8081),
      rules: readFileSync(resolve(here, "firestore.rules"), "utf8"),
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

describe("Firebase rules baseline", () => {
  it("allows public curriculum reads but denies client writes", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(db.doc("curriculum/cpp-io").get());
    await assertFails(db.doc("curriculum/cpp-io").set({ titleVi: "Không được ghi" }));
  });

  it("allows public Wiki reads in Realtime Database but blocks client writes elsewhere", async () => {
    const database = testEnv.unauthenticatedContext().database();
    await assertSucceeds(database.ref("wikiArticles/wiki-cpp-complexity").once("value"));
    await assertFails(
      database.ref("wikiArticles/wiki-cpp-complexity").set({ titleVi: "Sửa trái phép" }),
    );
    await assertFails(database.ref("users/alice/private").once("value"));
    await assertFails(database.ref("users/alice/private").set({ value: "forbidden" }));
  });

  it("lets an owner read only their own user data", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc("users/alice/notes/n1").set({ titleVi: "Ghi chú" });
      await context.firestore().doc("users/bob/notes/n2").set({ titleVi: "Của Bob" });
      await context.firestore().doc("submissions/s1").set({ uid: "alice", verdict: "AC" });
    });

    const alice = testEnv.authenticatedContext("alice").firestore();
    await assertSucceeds(alice.doc("users/alice/notes/n1").get());
    await assertFails(alice.doc("users/bob/notes/n2").get());
    await assertSucceeds(alice.doc("submissions/s1").get());
    await assertFails(alice.doc("submissions/s2").get());
  });

  it("blocks every direct client write to owner-scoped collections", async () => {
    const alice = testEnv.authenticatedContext("alice").firestore();
    await assertFails(alice.doc("users/alice/settings/theme").set({ value: "dark" }));
    await assertFails(alice.doc("users/alice/notes/n3").set({ titleVi: "Mới" }));
    await assertFails(alice.doc("users/alice/projects/p1").set({ files: [] }));
    await assertFails(alice.doc("users/alice/progress/e1").set({ version: 1 }));
    await assertFails(alice.doc("users/alice/bookmarks/b1").set({ lessonId: "cpp-io" }));
  });

  it("blocks direct submission creation even when uid matches", async () => {
    const alice = testEnv.authenticatedContext("alice").firestore();
    await assertFails(alice.doc("submissions/s-new").set({ uid: "alice", verdict: "AC" }));
  });

  it("hides the idempotency ledger from all clients", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context
        .firestore()
        .doc("outboxProcessed/alice:note-1:v1")
        .set({ uid: "alice", operationId: "op-1" });
    });
    const alice = testEnv.authenticatedContext("alice").firestore();
    const anonymous = testEnv.unauthenticatedContext().firestore();
    await assertFails(alice.doc("outboxProcessed/alice:note-1:v1").get());
    await assertFails(alice.doc("outboxProcessed/alice:note-1:v1").set({ uid: "mallory" }));
    await assertFails(anonymous.doc("outboxProcessed/alice:note-1:v1").get());
  });
});
