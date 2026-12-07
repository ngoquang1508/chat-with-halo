import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { io } from "./index.js";
import { publishPinChange, publishRecallEvent, publishShowConversation } from "./messageEvents.js";

test("group pin events go only to members present when the message was created", () => {
  const calls = [];
  const toRoom = mock.method(io, "to", room => ({ emit: (event, payload) => calls.push([room, event, payload]) }));
  try {
    const message = { createdAt: new Date("2025-01-02"), conversationId: "group-id" };
    const conversation = { type: "group", participants: [
      { userId: "old-member", joinedAt: new Date("2025-01-01") },
      { userId: "new-member", joinedAt: new Date("2025-01-03") },
    ] };
    publishPinChange(conversation, message, "message:pinned");
    assert.deepEqual(calls, [["old-member", "message:pinned", message]]);
  } finally {
    toRoom.mock.restore();
  }
});

test("direct and recall events preserve rooms and payloads", () => {
  const calls = [];
  const toRoom = mock.method(io, "to", room => ({ emit: (event, payload) => calls.push([room, event, payload]) }));
  try {
    const message = { _id: "message-id", conversationId: "conversation-id" };
    publishShowConversation("recipient-id", "conversation-id");
    publishPinChange({ type: "direct" }, message, "message:unpinned");
    publishRecallEvent(message, "message:recalled");
    assert.deepEqual(calls, [
      ["recipient-id", "show-conversation", { conversationId: "conversation-id" }],
      ["conversation-id", "message:unpinned", message],
      ["conversation-id", "message:recalled", { _id: "message-id", conversationId: "conversation-id" }],
    ]);
  } finally {
    toRoom.mock.restore();
  }
});
