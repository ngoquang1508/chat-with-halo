import { test, mock } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import express from "express";
import Friend from "../models/Friend.js";
import router from "../routes/friendRoute.js";
import { getFriendSuggestions } from "./friendService.js";

const id = (n) => new mongoose.Types.ObjectId(n.toString(16).padStart(24, "0"));
const userId = id(1);
const friendId = id(2);
const findResult = (rows) => ({ select: () => ({ lean: async () => rows }) });

test("cold start returns empty without querying candidates", async () => {
  const find = mock.method(Friend, "find", () => findResult([]));
  const aggregate = mock.method(Friend, "aggregate", () => { throw new Error("unexpected aggregate"); });
  try {
    assert.deepEqual(await getFriendSuggestions(userId), []);
    assert.equal(aggregate.mock.calls.length, 0);
  } finally {
    find.mock.restore();
    aggregate.mock.restore();
  }
});

test("suggestion pipeline counts distinct mutuals and filters before sorting and limiting", async () => {
  const find = mock.method(Friend, "find", () => findResult([{ userA: friendId, userB: userId }]));
  let pipeline;
  const aggregate = mock.method(Friend, "aggregate", async (p) => { pipeline = p; return []; });
  try {
    await getFriendSuggestions(userId, 7);
    assert.deepEqual(pipeline[0].$match.$or, [{ userA: { $in: [friendId] } }, { userB: { $in: [friendId] } }]);
    assert.deepEqual(pipeline[3].$match["edges.candidate"].$nin, [userId, friendId]);
    assert.deepEqual(pipeline[4].$group.mutuals, { $addToSet: "$edges.mutual" });
    const lookup = pipeline[5].$lookup;
    assert.deepEqual(lookup.pipeline[0].$match.status.$in, ["pending", "declined"]);
    assert.equal(lookup.pipeline[0].$match.$expr.$or.length, 2);
    assert.deepEqual(pipeline[6], { $match: { "blockedRequests.0": { $exists: false } } });
    assert.equal(pipeline[8].$unwind, "$user");
    assert.deepEqual(pipeline.at(-2), { $sort: { mutualFriendsCount: -1, _id: 1 } });
    assert.deepEqual(pipeline.at(-1), { $limit: 7 });
  } finally {
    find.mock.restore();
    aggregate.mock.restore();
  }
});

test("GET suggestions validates limit and returns the requested response", async () => {
  const find = mock.method(Friend, "find", () => findResult([{ userA: userId, userB: friendId }]));
  const limits = [];
  const result = [{ _id: id(3), username: "alice", displayName: "Alice", avatarUrl: null, mutualFriendsCount: 2 }];
  const aggregate = mock.method(Friend, "aggregate", async (pipeline) => { limits.push(pipeline.at(-1).$limit); return result; });
  const app = express();
  app.use((req, res, next) => { req.user = { _id: userId }; next(); });
  app.use("/api/friends", router);
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/friends/suggestions`;
    for (const query of ["?limit=0", "?limit=51", "?limit=-1", "?limit=1.5", "?limit=abc", "?limit=", "?limit=1&limit=2", "?limit=1e1"]) {
      const response = await fetch(base + query);
      assert.equal(response.status, 400, query);
    }
    for (const query of ["", "?limit=1", "?limit=50"]) {
      const response = await fetch(base + query);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { suggestions: JSON.parse(JSON.stringify(result)) });
    }
    assert.deepEqual(limits, [20, 1, 50]);
  } finally {
    server.close();
    find.mock.restore();
    aggregate.mock.restore();
  }
});
