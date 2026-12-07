import { io } from "./index.js";

export const requestReceived = (to, payload) => {
  io.to(to.toString()).emit("friend-request:received", payload);
};

export const requestAccepted = (to, payload) => {
  io.to(to.toString()).emit("friend-request:accepted", payload);
};
