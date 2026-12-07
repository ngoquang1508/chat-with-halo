import { test } from "node:test";
import assert from "node:assert/strict";
import { emitNewMessage } from "./newMessageEvents.js";

test("group new-message hides replies older than each member's join", () => {
  const calls = [];
  const io = { to: room => ({ emit: (event, payload) => calls.push({ room, event, payload }) }) };
  const createdAt = new Date("2025-01-03");
  const replyTo = { createdAt: new Date("2025-01-01") };
  const message = { _id: "m", content: "hello", createdAt, toObject: () => ({ _id: "m", replyTo }) };
  const conversation = { _id: "group", type: "group", unreadCounts: new Map([["old", 1], ["new", 2]]), participants: [
    { userId: "old", joinedAt: new Date("2024-12-31") },
    { userId: "new", joinedAt: new Date("2025-01-02") },
  ] };
  emitNewMessage(io, conversation, message, { _id: "sender", displayName: "Sender", avatarUrl: null });
  assert.deepEqual(calls.map(call => [call.room, call.event]), [["old", "new-message"], ["new", "new-message"]]);
  assert.deepEqual(calls[0].payload.message.replyTo, replyTo);
  assert.equal(calls[1].payload.message.replyTo, null);
  assert.deepEqual(calls[1].payload.unreadCounts, { old: 1, new: 2 });
});
