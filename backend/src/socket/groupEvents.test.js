import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { io } from "./index.js";
import { revokeGroupAccess, publishGroupUpdate, publishGroupJoined } from "./groupEvents.js";

test("revoking group access removes sockets before notifying the user", () => {
  const calls = [];
  const inRoom = mock.method(io, "in", room => ({
    socketsLeave: target => calls.push(["leave", room, target]),
  }));
  const toRoom = mock.method(io, "to", room => ({
    emit: (event, payload) => calls.push(["emit", room, event, payload]),
  }));
  try {
    revokeGroupAccess("group-id", "user-id", "kicked");
    assert.deepEqual(calls, [
      ["leave", "user-id", "group-id"],
      ["emit", "user-id", "group:access-revoked", { conversationId: "group-id", reason: "kicked" }],
    ]);
  } finally {
    inRoom.mock.restore();
    toRoom.mock.restore();
  }
});

test("group updates and joins retain their rooms and payloads", () => {
  const calls = [];
  const toRoom = mock.method(io, "to", room => ({
    emit: (event, payload) => calls.push([room, event, payload]),
  }));
  try {
    publishGroupUpdate("group-id");
    publishGroupJoined("group-id", "user-id");
    assert.deepEqual(calls, [
      ["group-id", "group:updated", { conversationId: "group-id", conversation: null }],
      ["user-id", "group:joined", { conversationId: "group-id", conversation: null }],
    ]);
  } finally {
    toRoom.mock.restore();
  }
});
