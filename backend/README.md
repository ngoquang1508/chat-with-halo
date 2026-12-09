# Halo Chat — Backend

Node.js, Express 5, Mongoose (MongoDB), and Socket.IO backend server for the Halo Chat application.

---

## Tech Stack

- **Runtime & Framework**: Node.js (ES Modules), Express `^5.1.0`
- **Database**: MongoDB with Mongoose `^8.19.0`
- **Real-Time**: Socket.IO `^4.8.1`
- **Authentication**: `jsonwebtoken` `^9.0.2`, `bcrypt` `^6.0.0`, `cookie-parser` `^1.4.7`
- **File Uploads**: `multer` `^2.0.2` (memory storage, 5 MB limit) + `cloudinary` `^2.8.0`
- **API Docs**: `swagger-ui-express` `^5.0.1` served at `/api-docs` (`src/swagger.json`)

---

## Database Models (`src/models/`)

| Model | Key Fields | Indexes |
| --- | --- | --- |
| `User` | `username` (unique, lowercase), `hashedPassword`, `email` (unique, lowercase), `displayName`, `avatarUrl`, `avatarId`, `bio` (max 500), `phone`, timestamps | Unique on `username`, `email` |
| `Session` | `userId` (ref `User`), `refreshToken` (unique), `expiresAt`, timestamps | `userId`, TTL index on `expiresAt` (`expireAfterSeconds: 0`) |
| `Friend` | `userA` (ref `User`), `userB` (ref `User`), timestamps; pre-save hook orders `userA < userB` | Unique compound `{ userA: 1, userB: 1 }`, `{ userB: 1 }` |
| `FriendRequest` | `from` (ref `User`), `to` (ref `User`), `message` (max 300), `status` (`pending` \| `accepted` \| `declined`), timestamps | Unique `{ from: 1, to: 1 }`, `{ to: 1 }`, `{ to: 1, status: 1 }` |
| `Conversation` | `type` (`direct` \| `group`), `participants` (`[{ userId, joinedAt }]`), `group` (`{ name, createdBy }`), `lastMessageAt`, `seenBy`, `lastMessage` (`{ _id, content, sender, createdAt, isRecalled }`), `unreadCounts` (Map of Number), `hiddenFor`, `mutedBy` (`[{ userId, mutedUntil }]`), `pinnedMessages`, timestamps | `{ "participants.userId": 1, lastMessageAt: -1 }` |
| `Message` | `conversationId` (ref `Conversation`), `type` (`text` \| `system`), `senderId` (ref `User`), `content`, `imgUrl`, `isPinned`, `pinnedBy`, `pinnedAt`, `deletedFor`, `isRecalled`, `recalledAt`, `replyTo` (ref `Message`), timestamps | `conversationId`, `{ conversationId: 1, createdAt: -1 }`, `{ conversationId: 1, isPinned: 1 }` |

---

## Authentication & Authorization

- **Access Token**: JWT signed with `ACCESS_TOKEN_SECRET`, TTL `30m`, sent via `Authorization: Bearer <token>` header.
- **Refresh Token**: 64-byte random hex string stored in the `Session` collection, TTL `14 days`, set as an `httpOnly`, `secure`, `sameSite: "none"` cookie named `refreshToken`.
- **Middleware (`src/middlewares/`)**:
  - `protectedRoute`: Verifies JWT access token and attaches `req.user` (without `hashedPassword`). Applied to all `/api/users`, `/api/friends`, `/api/messages`, `/api/groups`, and `/api/conversations` routes.
  - `socketAuthMiddleware`: Verifies `socket.handshake.auth?.token` and attaches `socket.user`.
  - `conversationAccess` / `messageAccess`: Verifies the user is a participant in the target conversation and enforces group `joinedAt` visibility boundaries.
  - `checkFriendship` / `checkGroupMembership`: Ensures direct messages or group additions only target friends, and group messages are only sent by members.
  - `lockRoute` / `withConversationLock` (`src/utils/conversationLock.js`): In-memory per-conversation promise queue serializing concurrent message, group, and socket join operations.

---

## REST API Endpoints

Interactive Swagger documentation is available at `GET /api-docs`.

### Auth (`/api/auth` — Public)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Register a new user (`username`, `password`, `email`, `firstName`, `lastName`) |
| `POST` | `/api/auth/signin` | Authenticate user, set `refreshToken` cookie, return `accessToken` and `displayName` |
| `POST` | `/api/auth/signout` | Delete `Session` and clear `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Validate `refreshToken` cookie and issue a new JWT `accessToken` |

### Users (`/api/users` — Protected)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/users/me` | Get authenticated user profile |
| `PATCH` | `/api/users/me` | Update `displayName`, `bio`, or `phone` |
| `GET` | `/api/users/search?username=...` | Case-insensitive regex search by `username` or `displayName` (max 20 results) |
| `POST` | `/api/users/uploadAvatar` | Upload avatar image (`file` field, max 5 MB) to Cloudinary (`halo_chat/avatars`, 200×200) and remove previous avatar |

### Friends (`/api/friends` — Protected)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/friends` | List all friends |
| `GET` | `/api/friends/suggestions` | Mutual-friend suggestions via MongoDB aggregation |
| `GET` | `/api/friends/requests` | Get sent and received friend requests |
| `POST` | `/api/friends/requests` | Send a friend request (`to`, `message`) |
| `POST` | `/api/friends/requests/:requestId/accept` | Accept a received friend request |
| `POST` | `/api/friends/requests/:requestId/decline` | Decline a received friend request |

### Conversations (`/api/conversations` — Protected)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/conversations` | Create or reopen a `direct` conversation or create a `group` conversation |
| `GET` | `/api/conversations` | List visible conversations sorted by `lastMessageAt` desc |
| `GET` | `/api/conversations/groups` | List all group conversations the user belongs to |
| `GET` | `/api/conversations/:conversationId` | Get conversation details |
| `PATCH` | `/api/conversations/:conversationId/reopen` | Remove user from `hiddenFor` on a group |
| `GET` | `/api/conversations/:conversationId/messages` | Cursor-paginated messages (`limit`, `cursor`) filtered by `deletedFor` and group `joinedAt` |
| `GET` | `/api/conversations/:conversationId/messages/around/:messageId` | Fetch messages before and after a target message (`limit` 4–50, default 20) |
| `PATCH` | `/api/conversations/:conversationId/seen` | Mark conversation as seen and reset user's unread count |
| `PATCH` | `/api/conversations/:conversationId/hide` | Hide conversation for current user |
| `PATCH` | `/api/conversations/:conversationId/leave` | Leave a group conversation |
| `PATCH` | `/api/conversations/:conversationId/mute` | Toggle mute on a conversation (`mutedUntil` optional) |
| `GET` | `/api/conversations/:id/pinned-messages` | List pinned messages in a conversation |

### Messages (`/api/messages` — Protected)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/messages/direct` | Send a direct message (`recipientId`, `content`, optional `conversationId`, `replyTo`) |
| `POST` | `/api/messages/group` | Send a group message (`conversationId`, `content`, optional `replyTo`) |
| `PUT` | `/api/messages/:id/pin` | Pin a message |
| `PUT` | `/api/messages/:id/unpin` | Unpin a message |
| `PUT` | `/api/messages/:id/hide` | Hide a message for the current user (`deletedFor`) |
| `PUT` | `/api/messages/:id/recall` | Recall a message sent by the current user (`isRecalled`, clears `content` and unpins if pinned) |

### Groups (`/api/groups` — Protected)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/groups/:id/members` | Add friend members to a group |
| `DELETE` | `/api/groups/:id/members/:userId` | Kick a member from a group (owner only) |
| `POST` | `/api/groups/:id/leave` | Leave a group (owner cannot leave) |
| `PATCH` | `/api/groups/:id/name` | Rename a group (owner only, 1–100 chars) |
| `DELETE` | `/api/groups/:id` | Disband a group and delete its messages (owner only, requires MongoDB transactions) |

---

## Socket.IO Events (`src/socket/`)

On connection, each authenticated socket joins a personal room (`userId`) and all conversation rooms where the user is a participant. Online presence is tracked in an in-memory `Map<string, Set<string>>` (`onlineUsers`) to support multiple tabs/devices per user.

### Client → Server

| Event | Payload | Behavior |
| --- | --- | --- |
| `join-conversation` | `conversationId: string` | Verifies participant membership under `withConversationLock` and joins the room |

### Server → Client

| Event | Target | Description |
| --- | --- | --- |
| `online-users` | Broadcast | Array of currently online `userId` strings |
| `new-message` | Conversation room / Group participants | New message payload, updated `lastMessage`, `lastMessageAt`, and `unreadCounts` |
| `read-message` | Direct conversation room | Updated `conversation` and `lastMessage` after `markAsSeen` |
| `show-conversation` | Recipient user room | Prompts client to fetch/unhide a direct conversation |
| `new-group` | Group participant user rooms | Newly created group conversation object |
| `group:updated` | Group room | Notifies members of group message, seen, or metadata updates |
| `group:joined` | Added user room | Notifies newly added member to join the conversation room |
| `group:access-revoked` | Removed user room | Emitted with `reason` (`"left"`, `"kicked"`, or `"disbanded"`) after removing socket from room |
| `message:pinned` | Conversation room / Eligible group participants | Broadcasts newly pinned message |
| `message:unpinned` | Conversation room / Eligible group participants | Broadcasts unpinned message |
| `message:recalled` | Conversation room | Broadcasts `{ _id, conversationId }` when a message is recalled |
| `friend-request:received` | Recipient user room | Real-time incoming friend request |
| `friend-request:accepted` | Sender user room | Real-time acceptance notification (`displayName`, `avatarUrl`) |

---

## Environment Variables

See [`.env.example`](.env.example):

| Variable | Description |
| --- | --- |
| `PORT` | HTTP server port (defaults to `5001`) |
| `MONGODB_CONNECTIONSTRING` | MongoDB connection URI |
| `ACCESS_TOKEN_SECRET` | Secret key for signing/verifying JWT access tokens |
| `CLIENT_URL` | Allowed CORS origin for Express and Socket.IO (e.g., `http://localhost:5173`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

---

## Scripts & Testing

```bash
# Install dependencies
npm install

# Run in development mode (nodemon)
npm run dev

# Run in production mode
npm start

# Run unit tests (node --test)
npm test
```

---

## Backend Deployment Limitations

- **Single-Process Lock**: Group membership, socket joins, and message operations are serialized by an in-memory per-conversation lock (`src/utils/conversationLock.js`). Run **exactly one** Node.js server process for these guarantees; multiple workers, replicas, or servers do not share this lock and can expose messages to removed members. A distributed lock or database-backed authorization and event delivery design is required before scaling out.
- **MongoDB Transactions**: Group disband (`DELETE /api/groups/:id`) requires MongoDB transaction support (a replica set or sharded cluster); it fails with HTTP `503` when transactions are unavailable. Other membership changes and system messages are not transactional and can be partially applied on a database error or process crash.
- **Timestamp Boundary**: Message visibility uses millisecond timestamps (`joinedAt`). A message created in the same millisecond as a join can be visible to the new member even if it was created immediately before the join. This boundary is not safe for strict historical isolation.
- **Integration Tests**: Integration tests for these operations require an isolated MongoDB instance.
