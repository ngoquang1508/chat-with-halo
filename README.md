# Halo Chat (`chat-with-halo`)

A full-stack real-time messaging web application built with React, TypeScript, Express, MongoDB, and Socket.IO. Halo supports direct messaging, group chats, friend management with mutual-friend suggestions, message pinning/replying/recalling, browser notifications, and profile customization.

> For component-level and API-level details, see the dedicated documentation:
> - [Frontend Documentation](frontend/README.md)
> - [Backend Documentation](backend/README.md)

---

## Features

- **Authentication & Sessions**: Sign up, sign in, sign out, and automatic access token refresh using short-lived JWT access tokens (`30m`) and HTTP-only `refreshToken` cookies (`14 days`) backed by MongoDB sessions.
- **Direct & Group Conversations**:
  - 1-on-1 direct messaging between friends.
  - Group chat creation, renaming (owner only), adding friend members, kicking members (owner only), leaving groups, reopening hidden groups, and disbanding groups (owner only, transactional).
  - Conversation muting (timed or indefinite), hiding, and unread message counters.
  - Read receipts (`seenBy`) and real-time online presence tracking across multiple tabs/connections.
- **Rich Messaging**:
  - Cursor-based infinite scroll pagination and jump-to-message (`messages/around/:messageId`) for pinned or replied messages.
  - Reply to messages, pin/unpin messages, hide messages for self (`deletedFor`), and recall messages for everyone (`isRecalled`).
  - Emoji picker integration and system messages for group membership/rename events.
- **Friend System**:
  - Search users by username or display name.
  - Send, accept, and decline friend requests with real-time Socket.IO notifications.
  - Mutual-friend suggestions computed via MongoDB aggregation.
- **User Profile & Preferences**:
  - Update display name, bio, and phone number.
  - Crop and upload profile avatars to Cloudinary (resized to 200×200).
  - Light/dark theme toggle persisted in local storage and browser desktop notifications when the tab is inactive.

---

## Screenshots

### Sign In
![Sign In](docs/images/signin.jpg)

### Real-Time Chat & Replies
![Chat Window](docs/images/chat-window.png)

### Friends & Mutual Suggestions
![People View](docs/images/people-view.png)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 7, React Router 7, Zustand 5, Axios, Socket.IO Client 4, Tailwind CSS v4, Radix UI, Sonner, React Hook Form, Zod, Emoji Mart, React Easy Crop |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose 8 (MongoDB), Socket.IO 4, JSON Web Token (`jsonwebtoken`), `bcrypt`, Multer, Cloudinary SDK, Swagger UI Express |
| **Deployment Config** | Vercel SPA rewrites (`frontend/vercel.json`) |

---

## System Architecture

```mermaid
flowchart LR
  Client["React SPA (Vite + Zustand)"]
  API["Express 5 REST API (/api/*)"]
  WS["Socket.IO Server"]
  Auth["JWT + Refresh Cookie Auth"]
  DB[("MongoDB (Mongoose)")]
  CDN["Cloudinary (Avatars)"]

  Client -- "HTTPS / Axios (Bearer JWT + Cookies)" --> API
  Client -- "WebSocket (auth.token)" --> WS
  API --> Auth
  WS --> Auth
  API --> DB
  WS --> DB
  API -- "Avatar Upload" --> CDN
```

---

## Project Structure

```text
chat-with-halo/
├── backend/                  # Express + Socket.IO + Mongoose API server
│   ├── src/
│   │   ├── controllers/      # Route handlers
│   │   ├── libs/             # Database connection
│   │   ├── middlewares/      # Auth, socket auth, friendship/group/access, Multer upload
│   │   ├── models/           # Mongoose schemas (User, Session, Friend, FriendRequest, Conversation, Message)
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Business logic & node:test unit tests
│   │   ├── socket/           # Socket.IO server, room management, and event publishers
│   │   ├── utils/            # In-memory per-conversation lock & message helpers
│   │   ├── server.js         # Entry point
│   │   └── swagger.json      # OpenAPI / Swagger specification
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── frontend/                 # React + TypeScript + Vite client
│   ├── public/
│   ├── src/
│   │   ├── components/       # UI primitives, chat window/sidebar/info, friends, profile, dialogs
│   │   ├── hooks/            # Custom React hooks
│   │   ├── lib/              # Axios interceptor & browser notification helpers
│   │   ├── pages/            # SignInPage, SignUpPage, ChatAppPage
│   │   ├── services/         # REST API client wrappers
│   │   ├── stores/           # Zustand state stores
│   │   ├── types/            # TypeScript interfaces
│   │   └── utils/            # Image crop utility
│   ├── .env.development
│   ├── .env.production
│   ├── package.json
│   ├── vite.config.ts
│   └── README.md
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended, ES modules enabled) and **npm**
- **MongoDB** instance (MongoDB Atlas or local replica set — note that group disband requires MongoDB transaction support)
- **Cloudinary** account (for avatar uploads)

### 1. Clone the repository

```bash
git clone https://github.com/ngoquang1508/chat-with-halo.git
cd chat-with-halo
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Create a `.env` file in `backend/` based on [`backend/.env.example`](backend/.env.example):

```env
PORT=5001
MONGODB_CONNECTIONSTRING=<your-mongodb-connection-string>
ACCESS_TOKEN_SECRET=<your-jwt-secret>
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
```

Start the backend development server:

```bash
npm run dev
```

The API server runs at `http://localhost:5001` and serves Swagger UI at `http://localhost:5001/api-docs`.

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Verify `frontend/.env.development` points to your local backend:

```env
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001/
```

Start the Vite development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.
