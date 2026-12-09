import { test, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protectedRoute } from "../middlewares/authMiddleware.js";
import router from "../routes/userRoute.js";

const userId = "507f1f77bcf86cd799439011";

test("PATCH /users/me authenticates, validates and updates only profile fields", async () => {
  const previousSecret = process.env.ACCESS_TOKEN_SECRET;
  process.env.ACCESS_TOKEN_SECRET = "profile-test-secret";
  const find = mock.method(User, "findById", () => ({ select: () => ({ lean: async () => ({ _id: userId }) }) }));
  const calls = [];
  let result = "success";
  const update = mock.method(User, "findByIdAndUpdate", (id, changes, options) => {
    calls.push({ id, changes, options });
    return { select: (fields) => ({ lean: async () => {
      if (result === "missing") return null;
      if (result === "error") throw new Error("database error");
      return { _id: id, username: "alice", ...changes.$set, selectedFields: fields };
    } }) };
  });
  const app = express();
  app.use(express.json());
  app.use("/api/users", protectedRoute, router);
  const server = app.listen(0);
  const url = `http://127.0.0.1:${server.address().port}/api/users/me`;
  const token = jwt.sign({ userId }, process.env.ACCESS_TOKEN_SECRET);
  const patch = (body, authorization = `Bearer ${token}`) => fetch(url, {
    method: "PATCH", headers: { "content-type": "application/json", ...(authorization ? { authorization } : {}) }, body: JSON.stringify(body),
  });
  try {
    assert.equal((await patch({ bio: "x" }, null)).status, 401);
    assert.equal((await patch({ bio: "x" }, "Bearer invalid")).status, 403);
    for (const body of [{}, [], { email: "x" }, { displayName: "ok", role: "admin" }, { displayName: " " }, { displayName: null }, { bio: 5 }, { phone: {} }, { phone: "123" }, { phone: "1234567890123456" }, { phone: "abcdefg" }, { bio: "x".repeat(501) }]) {
      assert.equal((await patch(body)).status, 400, JSON.stringify(body));
    }
    assert.equal(calls.length, 0);
    const response = await patch({ displayName: "  Alice  ", bio: ` ${"x".repeat(500)} `, phone: " +84 123-456-789 " });
    assert.equal(response.status, 200);
    const { user } = await response.json();
    assert.equal(user.displayName, "Alice");
    assert.deepEqual(calls[0].changes, { $set: { displayName: "Alice", bio: "x".repeat(500), phone: "+84 123-456-789" } });
    assert.deepEqual(calls[0].options, { new: true, runValidators: true });
    assert.equal(calls[0].id, userId);
    assert.doesNotMatch(user.selectedFields, /hashedPassword|avatarId/);
    assert.equal((await patch({ bio: null, phone: "  " })).status, 200);
    assert.deepEqual(calls[1].changes, { $set: { bio: null, phone: null } });
    assert.equal((await patch({ phone: "+84 123-456-789" })).status, 200);
    assert.deepEqual(calls[2].changes, { $set: { phone: "+84 123-456-789" } });
    assert.equal(User.schema.indexes().some(([fields, options]) => fields.phone && options.unique), false);
    result = "missing";
    assert.equal((await patch({ bio: null })).status, 404);
    result = "error";
    assert.equal((await patch({ bio: null })).status, 500);
  } finally {
    server.close();
    find.mock.restore();
    update.mock.restore();
    if (previousSecret === undefined) delete process.env.ACCESS_TOKEN_SECRET;
    else process.env.ACCESS_TOKEN_SECRET = previousSecret;
  }
});
