import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { withConversationLock, lockRoute } from "./conversationLock.js";

test("serializes equal ids regardless of hex case", async () => {
  const events = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const first = withConversationLock("ABCDEF0123456789ABCDEF01", async () => { events.push(1); await gate; events.push(2); });
  const second = withConversationLock("abcdef0123456789abcdef01", async () => { events.push(3); });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(events, [1]);
  release(); await Promise.all([first, second]);
  assert.deepEqual(events, [1, 2, 3]);
});
test("releases lock after failure and permits subsequent operations", async () => {
  await assert.rejects(withConversationLock("x", async () => { throw new Error("failure"); }));
  assert.equal(await withConversationLock("x", async () => 42), 42);
});
test("route holds lock until handler finishes after client disconnect", async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const events = [];
  const handler = lockRoute(() => "abc", async () => { events.push(1); await gate; events.push(2); });
  const first = handler({}, { destroyed: true }, error => { if (error) throw error; });
  await new Promise(resolve => setImmediate(resolve));
  const second = withConversationLock("abc", () => { events.push(3); });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(events, [1]);
  release(); await Promise.all([first, second]);
  assert.deepEqual(events, [1, 2, 3]);
});
test("different keys run independently", async () => {
  let release;
  const first = withConversationLock("a", () => new Promise(resolve => { release = resolve; }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await withConversationLock("b", async () => 7), 7);
  release(); await first;
});

test("Express awaits asynchronous middleware and controller before releasing", async () => {
  const app = express();
  const events = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  app.get("/", lockRoute(() => "express-test", async (req, res, next) => { await Promise.resolve(); events.push("middleware"); next(); }, async (req, res) => { events.push("controller"); await gate; res.send("ok"); }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  try {
    const response = fetch(`http://127.0.0.1:${server.address().port}/`);
    while (!events.includes("controller")) await new Promise(resolve => setImmediate(resolve));
    const queued = withConversationLock("express-test", () => events.push("queued"));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, ["middleware", "controller"]);
    release();
    assert.equal(await (await response).text(), "ok");
    await queued;
    assert.deepEqual(events, ["middleware", "controller", "queued"]);
  } finally { server.close(); }
});
