import Friend from "../models/Friend.js";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

export const sendFriendRequest = async (from, to, message, friendEvents) => {
  if (from.toString() === to.toString()) return { error: "self" };

  const userExists = await User.exists({ _id: to });
  if (!userExists) return { error: "userNotFound" };

  let userA = from.toString();
  let userB = to.toString();
  if (userA > userB) [userA, userB] = [userB, userA];

  const [alreadyFriends, existingRequest] = await Promise.all([
    Friend.findOne({ userA, userB }),
    FriendRequest.findOne({
      $or: [{ from, to }, { from: to, to: from }],
      status: "pending",
    }),
  ]);
  if (alreadyFriends) return { error: "alreadyFriends" };
  if (existingRequest) return { error: "existingRequest" };

  const request = await FriendRequest.findOneAndUpdate(
    { from, to },
    { from, to, message, status: "pending" },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const fromUser = await User.findById(from)
    .select("_id displayName avatarUrl username")
    .lean();

  friendEvents.requestReceived(to, {
    _id: request._id,
    from: fromUser,
    to,
    message: request.message,
    createdAt: request.createdAt,
  });
  return { request };
};

export const acceptFriendRequest = async (requestId, userId, user, friendEvents) => {
  const request = await FriendRequest.findById(requestId);
  if (!request) return { error: "notFound" };
  if (request.to.toString() !== userId.toString()) return { error: "forbidden" };

  await Friend.create({ userA: request.from, userB: request.to });
  await FriendRequest.findByIdAndUpdate(requestId, { status: "accepted" });
  const from = await User.findById(request.from)
    .select("_id displayName avatarUrl")
    .lean();

  friendEvents.requestAccepted(request.from, {
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  });
  return {
    newFriend: {
      _id: from?._id,
      displayName: from?.displayName,
      avatarUrl: from?.avatarUrl,
    },
  };
};

export const declineFriendRequest = async (requestId, userId) => {
  const request = await FriendRequest.findById(requestId);
  if (!request) return { error: "notFound" };
  if (request.to.toString() !== userId.toString()) return { error: "forbidden" };

  await FriendRequest.findByIdAndUpdate(requestId, { status: "declined" });
  return {};
};

export const getAllFriends = async (userId) => {
  const friendships = await Friend.find({
    $or: [{ userA: userId }, { userB: userId }],
  })
    .populate("userA", "_id displayName avatarUrl username")
    .populate("userB", "_id displayName avatarUrl username")
    .lean();

  if (!friendships.length) return [];
  return friendships.map((f) =>
    f.userA._id.toString() === userId.toString() ? f.userB : f.userA,
  );
};

export const getFriendRequests = async (userId) => {
  const populateFields = "_id username displayName avatarUrl";
  const [sent, received] = await Promise.all([
    FriendRequest.find({ from: userId }).populate("to", populateFields),
    FriendRequest.find({ to: userId }).populate("from", populateFields),
  ]);
  return { sent, received };
};

export const getPendingRequestCount = async (userId) =>
  FriendRequest.countDocuments({ to: userId, status: "pending" });
