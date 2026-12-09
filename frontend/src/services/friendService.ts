import api from "@/lib/axios";
import type { FriendSuggestion } from "@/types/user";

export const friendService = {
  async getSuggestions() {
    const res = await api.get<{ suggestions: FriendSuggestion[] }>("/friends/suggestions");
    return res.data.suggestions;
  },

  async searchByUsername(username: string) {
    const res = await api.get(`/users/search?username=${encodeURIComponent(username)}`);
    return res.data.user;
  },

  async searchUsers(query: string) {
    const res = await api.get(`/users/search?username=${encodeURIComponent(query)}`);
    return res.data.users ?? (res.data.user ? [res.data.user] : []);
  },

  async sendFriendRequest(to: string, message?: string) {
    const res = await api.post("/friends/requests", { to, message });
    return res.data.message;
  },

  async getAllFriendRequest() {
    try {
      const res = await api.get("/friends/requests");
      const { sent, received } = res.data;
      return { sent, received };
    } catch (error) {
      console.error("Lỗi khi gửi getAllFriendRequest", error);
    }
  },

  async acceptRequest(requestId: string) {
    try {
      const res = await api.post(`/friends/requests/${requestId}/accept`);
      return res.data;
    } catch (error) {
      console.error("Lỗi khi gửi acceptRequest", error);
      throw error;
    }
  },

  async declineRequest(requestId: string) {
    try {
      await api.post(`/friends/requests/${requestId}/decline`);
    } catch (error) {
      console.error("Lỗi khi gửi declineRequest", error);
      throw error;
    }
  },

  async getFriendList() {
    const res = await api.get("/friends");
    return res.data.friends;
  },
};
