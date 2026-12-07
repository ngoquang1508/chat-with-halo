// @ts-nocheck
import * as authService from "../services/authService.js";

export const signUp = async (req, res) => {
  try {
    const { username, password, email, firstName, lastName } = req.body;
    if (!username || !password || !email || !firstName || !lastName) {
      return res.status(400).json({
        message: "Không thể thiếu username, password, email, firstName, và lastName",
      });
    }

    const created = await authService.signUp({ username, password, email, firstName, lastName });
    if (!created) {
      return res.status(409).json({ message: "Tên đăng nhập đã tồn tại" });
    }
    return res.sendStatus(204);
  } catch (error) {
    console.error("Lỗi khi gọi signUp", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const signIn = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "Tên đăng nhập và mật khẩu không được để trống." });
    }

    const result = await authService.signIn({ username, password });
    if (!result) {
      return res.status(401).json({ message: "Tên đăng nhập hoặc mật khẩu không chính xác" });
    }

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: authService.REFRESH_TOKEN_TTL,
    });
    return res.status(200).json({
      message: "Đăng nhập thành công",
      displayName: result.user.displayName,
      accessToken: result.accessToken,
    });
  } catch (error) {
    console.error("Lỗi khi gọi signIn", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const signOut = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      await authService.signOut(token);
      res.clearCookie("refreshToken");
    }
    return res.sendStatus(204);
  } catch (error) {
    console.error("Lỗi khi gọi signOut", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ message: "Token không tồn tại." });
    }

    const result = await authService.refreshToken(token);
    if (result.error === "invalid") {
      return res.status(403).json({ message: "Token không hợp lệ hoặc đã hết hạn" });
    }
    if (result.error === "expired") {
      return res.status(403).json({ message: "Token đã hết hạn." });
    }
    return res.status(200).json({ accessToken: result.accessToken });
  } catch (error) {
    console.error("Lỗi khi gọi refreshToken", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
