import * as friendService from "../services/friendService.js";
import * as friendEvents from "../socket/friendEvents.js";

export const sendFriendRequest = async (req, res) => {
  try {
    const { to, message } = req.body;
    const result = await friendService.sendFriendRequest(req.user._id, to, message, friendEvents);
    if (result.error === "self") {
      return res.status(400).json({ message: "Không thể gửi lời mời kết bạn cho chính mình" });
    }
    if (result.error === "userNotFound") {
      return res.status(404).json({ message: "Người dùng không tồn tại" });
    }
    if (result.error === "alreadyFriends") {
      return res.status(400).json({ message: "Hai người đã là bạn bè" });
    }
    if (result.error === "existingRequest") {
      return res.status(400).json({ message: "Đã có lời mời kết bạn đang chờ" });
    }
    return res.status(201).json({ message: "Gửi lời mời kết bạn thành công", request: result.request });
  } catch (error) {
    console.error("Lỗi khi gửi yêu cầu kết bạn", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const acceptFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;
    const result = await friendService.acceptFriendRequest(requestId, userId, req.user, friendEvents);
    if (result.error === "notFound") {
      return res.status(404).json({ message: "Không tìm thấy lời mời kết bạn" });
    }
    if (result.error === "forbidden") {
      return res.status(403).json({ message: "Bạn không có quyền chấp nhận lời mời này" });
    }
    return res.status(200).json({ message: "Chấp nhận lời mời kết bạn thành công", newFriend: result.newFriend });
  } catch (error) {
    console.error("Lỗi khi chấp nhận lời mời kết bạn", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const declineFriendRequest = async (req, res) => {
  try {
    const result = await friendService.declineFriendRequest(req.params.requestId, req.user._id);
    if (result.error === "notFound") {
      return res.status(404).json({ message: "Không tìm thấy lời mời kết bạn" });
    }
    if (result.error === "forbidden") {
      return res.status(403).json({ message: "Bạn không có quyền từ chối lời mời này" });
    }
    return res.status(200).json({ message: "Đã từ chối lời mời kết bạn" });
  } catch (error) {
    console.error("Lỗi khi từ chối lời mời kết bạn", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const getAllFriends = async (req, res) => {
  try {
    const friends = await friendService.getAllFriends(req.user._id);
    return res.status(200).json({ friends });
  } catch (error) {
    console.error("Lỗi khi lấy danh sách bạn bè", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const getFriendSuggestions = async (req, res) => {
  const rawLimit = req.query.limit;
  if (rawLimit !== undefined && (typeof rawLimit !== "string" || !/^[1-9]\d*$/.test(rawLimit) || Number(rawLimit) > 50)) {
    return res.status(400).json({ message: "limit phải là số nguyên từ 1 đến 50" });
  }
  try {
    const suggestions = await friendService.getFriendSuggestions(req.user._id, rawLimit === undefined ? 20 : Number(rawLimit));
    return res.status(200).json({ suggestions });
  } catch (error) {
    console.error("Lỗi khi lấy đề xuất bạn bè", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const getFriendRequests = async (req, res) => {
  try {
    const { sent, received } = await friendService.getFriendRequests(req.user._id);
    res.status(200).json({ sent, received });
  } catch (error) {
    console.error("Lỗi khi lấy danh sách yêu cầu kết bạn", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const getPendingRequestCount = async (req, res) => {
  try {
    const count = await friendService.getPendingRequestCount(req.user._id);
    return res.status(200).json({ count });
  } catch (error) {
    console.error("Lỗi khi đếm lời mời kết bạn đang chờ", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
