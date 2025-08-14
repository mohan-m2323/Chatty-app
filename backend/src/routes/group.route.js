import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getUserGroups,
  createGroup,
  getGroupDetails,
  updateGroupInfo,
  addGroupMembers,
  removeGroupMember,
  changeGroupMemberRole,
  updateGroupSettings,
  getGroupMessages,
  sendGroupMessage
} from "../controllers/group.controller.js";

const router = express.Router();

// Get all groups for the logged-in user
router.get("/", protectRoute, getUserGroups);

// Create a new group
router.post("/", protectRoute, createGroup);

// Get group details
router.get("/:groupId", protectRoute, getGroupDetails);

// Update group info (name, description, profile pic)
router.put("/:groupId", protectRoute, updateGroupInfo);

// Add members to a group
router.post("/:groupId/members", protectRoute, addGroupMembers);

// Remove a member from a group
router.delete("/:groupId/members/:memberId", protectRoute, removeGroupMember);

// Change a member's role (promote/demote)
router.put("/:groupId/members/:memberId/role", protectRoute, changeGroupMemberRole);

// Update group settings
router.put("/:groupId/settings", protectRoute, updateGroupSettings);

// Get messages for a group
router.get("/:groupId/messages", protectRoute, getGroupMessages);

// Send a message to a group
router.post("/:groupId/messages", protectRoute, sendGroupMessage);

export default router;