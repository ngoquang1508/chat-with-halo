import bcrypt from "bcrypt";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import Session from "../models/Session.js";

const ACCESS_TOKEN_TTL = "30m";
export const REFRESH_TOKEN_TTL = 14 * 24 * 60 * 60 * 1000;

export const signUp = async ({ username, password, email, firstName, lastName }) => {
  const duplicate = await User.findOne({ username });
  if (duplicate) return false;

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({
    username,
    hashedPassword,
    email,
    displayName: `${lastName} ${firstName}`,
  });
  return true;
};

export const signIn = async ({ username, password }) => {
  const user = await User.findOne({ username });
  if (!user) return null;

  const passwordCorrect = await bcrypt.compare(password, user.hashedPassword);
  if (!passwordCorrect) return null;

  const accessToken = jwt.sign(
    { userId: user._id },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
  const refreshToken = crypto.randomBytes(64).toString("hex");
  await Session.create({
    userId: user._id,
    refreshToken,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL),
  });
  return { user, accessToken, refreshToken };
};

export const signOut = async (token) => {
  if (token) await Session.deleteOne({ refreshToken: token });
};

export const refreshToken = async (token) => {
  const session = await Session.findOne({ refreshToken: token });
  if (!session) return { error: "invalid" };
  if (session.expiresAt < new Date()) return { error: "expired" };

  const accessToken = jwt.sign(
    { userId: session.userId },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
  return { accessToken };
};
