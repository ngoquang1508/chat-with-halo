import User from "../models/User.js";

export const updateProfile = (userId, updates) =>
  User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true })
    .select("_id username email displayName avatarUrl bio phone createdAt updatedAt")
    .lean();
