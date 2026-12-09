import { uploadImageFromBuffer } from "../middlewares/uploadMiddleware.js";
import User from "../models/User.js";
import { v2 as cloudinary } from "cloudinary";

export const updateProfile = (userId, updates) =>
  User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true })
    .select("_id username email displayName avatarUrl bio phone createdAt updatedAt")
    .lean();

export const searchUserByUsername = async (username, user) => {
  const trimmed = username.trim();
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");

  return User.find({
    _id: { $ne: user._id },
    $or: [{ username: regex }, { displayName: regex }],
  })
    .select("_id displayName username avatarUrl bio")
    .limit(20)
    .lean();
};

export const uploadAvatar = async (file, userId) => {
  const currentUser = await User.findById(userId).select("avatarId").lean();
  const oldAvatarId = currentUser?.avatarId;
  const result = await uploadImageFromBuffer(file.buffer);
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { avatarUrl: result.secure_url, avatarId: result.public_id },
    { new: true }
  ).select("avatarUrl");

  if (oldAvatarId) {
    try {
      await cloudinary.uploader.destroy(oldAvatarId);
    } catch (destroyError) {
      console.error("Lỗi khi xoá ảnh avatar cũ trên Cloudinary:", destroyError);
    }
  }

  return updatedUser.avatarUrl;
};