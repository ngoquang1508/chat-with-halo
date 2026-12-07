import * as groupService from "../services/groupService.js";

async function respond(res, operation) {
  try {
    const result = await operation();
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
}

export const addMembers = (req, res) => respond(res, () => groupService.addMembers(req.params.id, req.user, req.body));
export const leaveGroup = (req, res) => respond(res, () => groupService.removeMember(req.params.id, req.user, undefined, true));
export const kickMember = (req, res) => respond(res, () => groupService.removeMember(req.params.id, req.user, req.params.userId, false));
export const renameGroup = (req, res) => respond(res, () => groupService.renameGroup(req.params.id, req.user, req.body));
export const disbandGroup = (req, res) => respond(res, () => groupService.disbandGroup(req.params.id, req.user));
