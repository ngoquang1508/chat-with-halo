import { test, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import express from "express";
import Conversation from "../models/Conversation.js";
import router from "../routes/conversationRoute.js";

const id = (n) => new mongoose.Types.ObjectId(n.toString(16).padStart(24, "0"));
const userId = id(1), otherId = id(2), groupId = id(3);

test("group listing includes hidden groups while the default list stays filtered", async () => {
  const joinedAt = new Date("2024-02-01");
  const group = {
    _id: groupId, type: "group", hiddenFor: [userId],
    participants: [{ userId: { _id: userId, displayName: "Member" }, joinedAt }],
    lastMessage: { content: "before joining", createdAt: new Date("2024-01-01") },
  };
  const queries = [];
  const find = mock.method(Conversation, "find", (query) => {
    queries.push(query);
    const chain = { sort: () => chain, populate: () => chain, lean: async () => query.type === "group" ? [group] : [] };
    return chain;
  });
  const app = express();
  app.use((req, res, next) => { req.user = { _id: userId }; next(); });
  app.use("/api/conversations", router);
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/conversations`;
    const response = await fetch(`${base}/groups`);
    assert.equal(response.status, 200);
    const { conversations } = await response.json();
    assert.equal(conversations.length, 1);
    assert.equal(conversations[0].type, "group");
    assert.equal(conversations[0].lastMessage, null);
    assert.equal(conversations[0].participants[0].displayName, "Member");
    const normal = await fetch(base);
    assert.deepEqual(await normal.json(), { conversations: [] });
    assert.deepEqual(queries, [
      { "participants.userId": userId, type: "group" },
      { "participants.userId": userId, hiddenFor: { $ne: userId } },
    ]);
  } finally {
    server.close();
    find.mock.restore();
  }
});

test("reopen requires membership, only updates groups and removes only the caller", async () => {
  let conversation = { type: "group", participants: [{ userId }], hiddenFor: [userId, otherId] };
  const findById = mock.method(Conversation, "findById", async () => conversation);
  const updates = [];
  const update = mock.method(Conversation, "findOneAndUpdate", async (filter, operation) => {
    updates.push({ filter, operation });
    if (conversation.type !== filter.type || !conversation.participants.some(p => String(p.userId) === String(filter["participants.userId"]))) return null;
    conversation.hiddenFor = conversation.hiddenFor.filter(id => String(id) !== String(operation.$pull.hiddenFor));
    return conversation;
  });
  const app = express();
  app.use((req, res, next) => { req.user = { _id: userId }; next(); });
  app.use("/api/conversations", router);
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/conversations`;
    const reopen = () => fetch(`${base}/${groupId}/reopen`, { method: "PATCH" });
    assert.equal((await reopen()).status, 200);
    assert.deepEqual(conversation.hiddenFor, [otherId]);
    assert.equal((await reopen()).status, 200);
    assert.deepEqual(updates[0].filter, { _id: String(groupId), type: "group", "participants.userId": userId });
    conversation = { type: "group", participants: [{ userId: otherId }] };
    assert.equal((await reopen()).status, 403);
    assert.equal(updates.length, 2);
    conversation = { type: "direct", participants: [{ userId }] };
    assert.equal((await reopen()).status, 404);
    assert.equal((await fetch(`${base}/invalid/reopen`, { method: "PATCH" })).status, 400);
    conversation = null;
    assert.equal((await reopen()).status, 404);
  } finally {
    server.close();
    findById.mock.restore();
    update.mock.restore();
  }
});
