# Halo Chat — Frontend

React + TypeScript + Vite frontend for the Halo Chat application.

---

## Tech Stack

- **Framework & Build**: React 18, TypeScript (`~5.9.3`), Vite 7 (`@vitejs/plugin-react`)
- **Routing**: React Router 7 (`react-router`)
- **State Management**: Zustand 5 (with `persist` middleware for auth, chat, and theme state)
- **Networking**: Axios (with automatic JWT refresh interceptor), `socket.io-client`
- **Styling & UI**: Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI primitives, `lucide-react`, `sonner` (toasts)
- **Forms & Validation**: `react-hook-form`, `zod`, `@hookform/resolvers`
- **Rich Chat Features**: `emoji-mart` / `@emoji-mart/react`, `react-infinite-scroll-component`, `react-easy-crop`

---

## Architecture & Routing

### Routes (`src/App.tsx`)

| Path | Access | Page |
| --- | --- | --- |
| `/signin` | Public | `SignInPage` |
| `/signup` | Public | `SignUpPage` |
| `/` | Protected (`ProtectedRoute`) | `ChatAppPage` |

On startup, `App.tsx` requests browser notification permission, syncs dark/light mode via `useThemeStore`, clears tab notifications on `visibilitychange`, and automatically connects/disconnects the Socket.IO client when `accessToken` changes.

### Responsive Layout (`src/pages/ChatAppPage.tsx`)

`ChatAppPage` implements a responsive 4-column desktop / mobile-adaptive layout:

1. **Navigation Rail / Bottom Nav** (`AppSideNav`, `AppBottomNav`): Switches between `conversations`, `friends`, and `profile` tabs, and triggers Add Friend and Friend Request modals.
2. **Secondary Sidebar** (`ChatSidebar` or `ProfileSidebarPanel`): Displays conversation list, filters, group panel, stories row, and search, or profile sections (`appearance`, `account`, `privacy`).
3. **Main Window** (`ChatWindow`, `PeopleView`, or `ChatWelcomeScreen`): Active chat message feed with infinite scroll, pinned message banner, reply preview, floating input, or the friends/people management view.
4. **Info Panel** (`ConversationInfoPanel`): Collapsible right column on desktop (`lg:flex`) or slide-over drawer on smaller viewports showing conversation profile, group member management, and actions (mute, hide, leave, disband).

---

## Directory Structure

```text
frontend/src/
├── components/
│   ├── auth/            # ProtectedRoute, Logout, signin-form, signup-form
│   ├── chat/
│   │   ├── info/        # ConversationInfoPanel, ConversationProfile, GroupMembers, ConversationActions
│   │   ├── sidebar/     # ChatSidebar, ConversationList, ConversationCard, ConversationFilters, GroupsSidebarPanel, SearchSidebar, FriendsStoriesRow
│   │   └── window/      # ChatWindow, ChatWindowBody, ChatHeader, FloatingMessageInput, MessageItem, MessageBubble, EmojiPicker, ActionButtons
│   ├── common/          # UserAvatar, GroupChatAvatar, StatusBadge, Logo, FloatingInput
│   ├── dialogs/         # NewMessageDialog, AddGroupMembersDialog, MuteDialog, confirmation dialogs
│   ├── friends/         # PeopleView, AddFriendModal, FriendRequestDialog, FriendItemCard, RequestItemCard
│   ├── navigation/      # AppSideNav, AppBottomNav
│   ├── profile/         # ProfileDialog, ProfileSidebarPanel, PersonalInfoForm, PreferencesForm, PrivacySettings, AvatarUploader
│   ├── skeleton/        # Loading skeletons for chat, conversations, messages, avatars
│   └── ui/              # Radix UI + Tailwind reusable primitives
├── hooks/               # use-mobile, useChatScroll, useConversationInfo, usePeopleView
├── lib/                 # axios.ts, notification.ts, utils.ts
├── pages/               # SignInPage, SignUpPage, ChatAppPage
├── services/            # authService, chatService, friendService, userService
├── stores/              # Zustand stores
├── types/               # chat.ts, navigation.ts, store.ts, user.ts
└── utils/               # cropImage.ts
```

---

## State Management (Zustand)

| Store | Persistence | Responsibilities |
| --- | --- | --- |
| `useAuthStore` | `auth-storage` (`user` only) | `accessToken`, `user`, `signUp`, `signIn`, `signOut`, `fetchMe`, `refresh`, `clearState` |
| `useChatStore` | `persist` | `conversations`, `messages` (by conversation ID with cursors), `activeConversationId`, `pinnedMessages`, `replyingTo`, `scrollTargetMessageId`, group access tracking |
| `useFriendStore` | In-memory | `friends`, `receivedList`, `sentList`, `unreadRequestCount`, `isRequestDialogOpen`, user search, request actions |
| `useSocketStore` | In-memory | `socket` instance, `onlineUsers`, Socket.IO event listeners (`new-message`, `read-message`, `group:*`, `new-group`, `show-conversation`, `message:*`, `friend-request:*`) |
| `useThemeStore` | `theme-storage` | `isDark` boolean, `toggleTheme`, `setTheme` (toggles `dark` class on `document.documentElement`) |
| `useUserStore` | In-memory | `updateAvatarUrl` (uploads avatar and refreshes user/conversations) |

---

## API & Socket.IO Integration

- **Axios Client (`src/lib/axios.ts`)**:
  - Configured with `baseURL: import.meta.env.VITE_API_URL` and `withCredentials: true`.
  - **Request Interceptor**: Attaches `Authorization: Bearer <accessToken>` from `useAuthStore`.
  - **Response Interceptor**: Intercepts `403` responses with `"Access token hết hạn hoặc không đúng"`, queues concurrent failed requests while calling `POST /auth/refresh`, updates the access token, and retries queued requests. Clears auth state if refresh fails.
- **Socket.IO Client (`src/stores/useSocketStore.ts`)**:
  - Connects to `import.meta.env.VITE_SOCKET_URL` using `transports: ["websocket"]` and `auth: { token: accessToken }`.
  - Automatically joins/leaves conversation rooms and updates Zustand stores in real time.
- **Vite Dev Proxy (`vite.config.ts`)**:
  - Proxies `/api` requests to `http://localhost:5001` during local development, and resolves `@/` to `./src`.

---

## Environment Variables

| Variable | Description | Development Value (`.env.development`) |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for REST API requests | `http://localhost:5001/api` |
| `VITE_SOCKET_URL` | Base URL for Socket.IO connection | `http://localhost:5001/` |

---

## Scripts & Setup

```bash
# Install dependencies
npm install

# Start development server (with HMR)
npm run dev

# Type-check and build for production
npm run build

# Run ESLint
npm run lint

# Preview production build
npm run preview
```
