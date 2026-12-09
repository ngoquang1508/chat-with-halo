import api from "@/lib/axios";
import type { User } from "@/types/user";

export type ProfileUpdates = {
  displayName?: string;
  bio?: string | null;
  phone?: string | null;
};

export const userService = {
  updateProfile: async (updates: ProfileUpdates) => {
    const { data } = await api.patch<{ user: User }>("/users/me", updates);
    return data.user;
  },
  uploadAvatar: async (formData: FormData) => {
    const res = await api.post("/users/uploadAvatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    if (res.status === 400) {
      throw new Error(res.data.message);
    }

    return res.data;
  },
};
