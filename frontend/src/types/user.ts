export interface User {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Friend {
  _id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
}

export interface FriendSuggestion extends Friend {
  mutualFriendsCount: number;
}

export interface FriendRequest {
  _id: string;
  from?: {
    _id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    bio?: string;
  };
  to?: {
    _id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    bio?: string;
  };
  message: string;
  status?: "pending" | "accepted" | "declined";
  createdAt: string;
  updatedAt: string;
}
