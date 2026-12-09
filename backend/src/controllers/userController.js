import { uploadImageFromBuffer } from "../middlewares/uploadMiddleware.js";
import User from "../models/User.js";
import { v2 as cloudinary } from "cloudinary";
import * as userService from "../services/userService.js";

export const authMe = async (req, res) => {
  try {
    const user = req.user; // lấy từ authMiddleware

    return res.status(200).json({
      user,
    });
  } catch (error) {
    console.error("Lỗi khi gọi authMe", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const updateMe = async (req, res) => {
  const body = req.body;
  const allowed = ["displayName", "bio", "phone"];
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length === 0 || Object.keys(body).some((key) => !allowed.includes(key))) {
    return res.status(400).json({ message: "Dữ liệu cập nhật không hợp lệ." });
  }

  const updates = {};
  for (const [key, value] of Object.entries(body)) {
    if (value === null && key !== "displayName") {
      updates[key] = null;
      continue;
    }
    if (typeof value !== "string") {
      return res.status(400).json({ message: `${key} phải là chuỗi${key !== "displayName" ? " hoặc null" : ""}.` });
    }
    const trimmed = value.trim();
    const invalidPhone = key === "phone" && trimmed &&
      (!/^\+?[\d ()-]+$/.test(trimmed) || !/^\d{7,15}$/.test(trimmed.replace(/\D/g, "")));
    if ((key === "displayName" && !trimmed) || (key === "bio" && trimmed.length > 500) || invalidPhone) {
      return res.status(400).json({ message: `${key} không hợp lệ.` });
    }
    updates[key] = key !== "displayName" && !trimmed ? null : trimmed;
  }

  try {
    const user = await userService.updateProfile(req.user._id, updates);
    if (!user) return res.status(404).json({ message: "người dùng không tồn tại." });
    return res.status(200).json({ user });
  } catch (error) {
    console.error("Lỗi khi cập nhật hồ sơ", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const searchUserByUsername = async (req, res) => {
  try {
    const { username } = req.query;

    if (!username || username.trim() === "") {
      return res.status(400).json({ message: "Cần cung cấp username trong query." });
    }

    const trimmed = username.trim();
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [{ username: regex }, { displayName: regex }],
    })
      .select("_id displayName username avatarUrl bio")
      .limit(20)
      .lean();

    return res.status(200).json({
      users,
      user: users[0] ?? null,
    });
  } catch (error) {
    console.error("Lỗi xảy ra khi searchUserByUsername", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const uploadAvatar = async (req, res) => {
  try {
    const file = req.file;
    const userId = req.user._id;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Lấy thông tin user hiện tại để kiểm tra avatarId cũ
    const currentUser = await User.findById(userId).select("avatarId").lean();
    const oldAvatarId = currentUser?.avatarId;

    const result = await uploadImageFromBuffer(file.buffer);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        avatarUrl: result.secure_url,
        avatarId: result.public_id,
      },
      {
        new: true,
      }
    ).select("avatarUrl");

    // Xoá ảnh avatar cũ trên Cloudinary để tránh lãng phí dung lượng lưu trữ
    if (oldAvatarId) {
      try {
        await cloudinary.uploader.destroy(oldAvatarId);
      } catch (destroyError) {
        console.error("Lỗi khi xoá ảnh avatar cũ trên Cloudinary:", destroyError);
      }
    }

    if (!updatedUser.avatarUrl) {
      return res.status(400).json({ message: "Avatar trả về null" });
    }

    return res.status(200).json({ avatarUrl: updatedUser.avatarUrl });
  } catch (error) {
    console.error("Lỗi xảy ra khi upload avatar", error);
    return res.status(500).json({ message: "Upload failed" });
  }
};
