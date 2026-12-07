import { Server } from "socket.io";
import http from "http";
import express from "express";
import { socketAuthMiddleware } from "../middlewares/socketMiddleware.js";
import { getUserConversationsForSocketIO } from "../controllers/conversationController.js";
import Conversation from "../models/Conversation.js";
import { withConversationLock } from "../utils/conversationLock.js";

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true,
  },
});

io.use(socketAuthMiddleware);

// Quản lý danh sách người dùng online: { userIdString: Set<socketId> }
// Dùng String làm key để tránh rò rỉ bộ nhớ (memory leak) do tham chiếu ObjectId
// và dùng Set để hỗ trợ 1 tài khoản mở nhiều tab / thiết bị
const onlineUsers = new Map();

io.on("connection", async (socket) => {
  const user = socket.user;
  const userId = user._id.toString();

  // Thêm socket ID vào Set của người dùng
  if (!onlineUsers.has(userId)) {
    onlineUsers.set(userId, new Set());
  }
  onlineUsers.get(userId).add(socket.id);

  // Phát danh sách user online (dạng chuỗi ID)
  io.emit("online-users", Array.from(onlineUsers.keys()));

  socket.on("disconnect", () => {
    const userSockets = onlineUsers.get(userId);
    if (userSockets) {
      userSockets.delete(socket.id);
      // Chỉ khi tất cả các tab / kết nối của user đã đóng mới xoá khỏi danh sách online
      if (userSockets.size === 0) {
        onlineUsers.delete(userId);
      }
    }
    io.emit("online-users", Array.from(onlineUsers.keys()));
  });

  socket.on("join-conversation", async (conversationId) => {
    try {
      if (typeof conversationId !== "string") return;
      await withConversationLock(conversationId, async () => {
        if (socket.connected && await Conversation.exists({ _id: conversationId, "participants.userId": user._id })) await socket.join(conversationId);
      });
    } catch (error) { console.error("Invalid socket join", error); }
  });

  socket.join(userId);
  const conversationIds = await getUserConversationsForSocketIO(user._id);
  for (const id of conversationIds) {
    await withConversationLock(id, async () => {
      if (socket.connected && await Conversation.exists({ _id: id, "participants.userId": user._id })) await socket.join(id);
    });
  }




});

export { io, app, server };
