import Group from "../models/group.model.js";
import GroupMessage from "../models/groupMessage.model.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";

// Get all groups for the logged-in user
export const getUserGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find all groups where the user is a member
    const groups = await Group.find({
      "members.userId": userId
    }).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    res.status(200).json(groups);
  } catch (error) {
    console.error("Error in getUserGroups: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Create a new group
export const createGroup = async (req, res) => {
  try {
    const { name, description, members, profilePic } = req.body;
    const createdBy = req.user._id;

    // Validate input
    if (!name.trim()) {
      return res.status(400).json({ error: "Group name is required" });
    }

    // Process profile picture if provided
    let profilePicUrl = "";
    if (profilePic) {
      const timestamp = new Date().getTime();
      const uploadResponse = await cloudinary.uploader.upload(profilePic, {
        public_id: `group_images/${createdBy}_${timestamp}`,
        overwrite: false
      });
      profilePicUrl = uploadResponse.secure_url;
    }

    // Create the group
    const newGroup = new Group({
      name,
      description,
      profilePic: profilePicUrl,
      createdBy,
      // The creator will be automatically added as admin by the pre-save hook
    });

    // Add members if provided
    if (members && members.length > 0) {
      // Filter out invalid members and the creator (who is already added as admin)
      const validMembers = members.filter(id => id !== createdBy.toString());
      
      // Add each member with 'member' role
      validMembers.forEach(memberId => {
        newGroup.members.push({
          userId: memberId,
          role: "member"
        });
      });
    }

    await newGroup.save();

    // Populate member details for the response
    const populatedGroup = await Group.findById(newGroup._id).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    res.status(201).json(populatedGroup);
  } catch (error) {
    console.error("Error in createGroup: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get group details
export const getGroupDetails = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user._id;

    // Find the group and check if user is a member
    const group = await Group.findOne({
      _id: groupId,
      "members.userId": userId
    }).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    if (!group) {
      return res.status(404).json({ error: "Group not found or you're not a member" });
    }

    res.status(200).json(group);
  } catch (error) {
    console.error("Error in getGroupDetails: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update group info (name, description, profile pic)
export const updateGroupInfo = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { name, description, profilePic } = req.body;
    const userId = req.user._id;

    // Find the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is an admin
    const userMember = group.members.find(member => 
      member.userId.toString() === userId.toString()
    );

    if (!userMember || userMember.role !== "admin") {
      return res.status(403).json({ error: "Only admins can update group info" });
    }

    // Update fields
    if (name) group.name = name;
    if (description !== undefined) group.description = description;

    // Process new profile picture if provided
    if (profilePic) {
      const timestamp = new Date().getTime();
      const uploadResponse = await cloudinary.uploader.upload(profilePic, {
        public_id: `group_images/${userId}_${timestamp}`,
        overwrite: false
      });
      group.profilePic = uploadResponse.secure_url;
    }

    await group.save();

    // Populate member details for the response
    const updatedGroup = await Group.findById(groupId).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    // Notify all group members about the update
    group.members.forEach(member => {
      io.to(`user_${member.userId}`).emit("groupUpdated", updatedGroup);
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in updateGroupInfo: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Add members to a group
export const addGroupMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { members } = req.body; // Array of user IDs
    const userId = req.user._id;

    if (!members || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ error: "No members provided" });
    }

    // Find the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user can add members
    const userMember = group.members.find(member => 
      member.userId.toString() === userId.toString()
    );

    if (!userMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    const canAddMembers = 
      userMember.role === "admin" || 
      (group.settings.whoCanAddMembers === "all");

    if (!canAddMembers) {
      return res.status(403).json({ error: "You don't have permission to add members" });
    }

    // Get current member IDs
    const currentMemberIds = group.members.map(member => member.userId.toString());

    // Filter out users who are already members
    const newMembers = members.filter(id => !currentMemberIds.includes(id));

    // Add new members
    newMembers.forEach(memberId => {
      group.members.push({
        userId: memberId,
        role: "member",
        addedAt: new Date()
      });
    });

    await group.save();

    // Populate member details for the response
    const updatedGroup = await Group.findById(groupId).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    // Notify all group members about the update
    group.members.forEach(member => {
      io.to(`user_${member.userId}`).emit("groupUpdated", updatedGroup);
    });

    // Notify new members they've been added to a group
    newMembers.forEach(memberId => {
      io.to(`user_${memberId}`).emit("addedToGroup", updatedGroup);
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in addGroupMembers: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Remove a member from a group
export const removeGroupMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;
    const userId = req.user._id;

    // Find the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is an admin or the member being removed is the user themselves (leaving)
    const userMember = group.members.find(member => 
      member.userId.toString() === userId.toString()
    );

    if (!userMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    const isSelfRemoval = userId.toString() === memberId;
    const isAdmin = userMember.role === "admin";

    if (!isSelfRemoval && !isAdmin) {
      return res.status(403).json({ error: "Only admins can remove other members" });
    }

    // Check if member exists in the group
    const memberIndex = group.members.findIndex(member => 
      member.userId.toString() === memberId
    );

    if (memberIndex === -1) {
      return res.status(404).json({ error: "Member not found in the group" });
    }

    // Check if trying to remove the last admin
    const memberToRemove = group.members[memberIndex];
    if (memberToRemove.role === "admin") {
      const adminCount = group.members.filter(member => member.role === "admin").length;
      if (adminCount <= 1) {
        return res.status(400).json({ error: "Cannot remove the last admin from the group" });
      }
    }

    // Remove the member
    group.members.splice(memberIndex, 1);

    // If the group has no members left, delete the group
    if (group.members.length === 0) {
      await Group.findByIdAndDelete(groupId);
      return res.status(200).json({ message: "Group deleted as it has no members left" });
    }

    await group.save();

    // Populate member details for the response
    const updatedGroup = await Group.findById(groupId).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    // Notify all remaining group members about the update
    group.members.forEach(member => {
      io.to(`user_${member.userId}`).emit("groupUpdated", updatedGroup);
    });

    // Notify the removed member
    io.to(`user_${memberId}`).emit("removedFromGroup", { groupId });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in removeGroupMember: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Change a member's role (promote/demote)
export const changeGroupMemberRole = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;
    const { role } = req.body; // "admin" or "member"
    const userId = req.user._id;

    if (role !== "admin" && role !== "member") {
      return res.status(400).json({ error: "Invalid role" });
    }

    // Find the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is an admin
    const userMember = group.members.find(member => 
      member.userId.toString() === userId.toString()
    );

    if (!userMember || userMember.role !== "admin") {
      return res.status(403).json({ error: "Only admins can change member roles" });
    }

    // Find the member to update
    const memberToUpdate = group.members.find(member => 
      member.userId.toString() === memberId
    );

    if (!memberToUpdate) {
      return res.status(404).json({ error: "Member not found in the group" });
    }

    // If demoting an admin, check if they're the last admin
    if (memberToUpdate.role === "admin" && role === "member") {
      const adminCount = group.members.filter(member => member.role === "admin").length;
      if (adminCount <= 1) {
        return res.status(400).json({ error: "Cannot demote the last admin" });
      }
    }

    // Update the role
    memberToUpdate.role = role;
    await group.save();

    // Populate member details for the response
    const updatedGroup = await Group.findById(groupId).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    // Notify all group members about the update
    group.members.forEach(member => {
      io.to(`user_${member.userId}`).emit("groupUpdated", updatedGroup);
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in changeGroupMemberRole: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update group settings
export const updateGroupSettings = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { whoCanAddMembers, whoCanChangeGroupInfo } = req.body;
    const userId = req.user._id;

    // Find the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is an admin
    const userMember = group.members.find(member => 
      member.userId.toString() === userId.toString()
    );

    if (!userMember || userMember.role !== "admin") {
      return res.status(403).json({ error: "Only admins can update group settings" });
    }

    // Update settings
    if (whoCanAddMembers && (whoCanAddMembers === "admins" || whoCanAddMembers === "all")) {
      group.settings.whoCanAddMembers = whoCanAddMembers;
    }

    if (whoCanChangeGroupInfo && (whoCanChangeGroupInfo === "admins" || whoCanChangeGroupInfo === "all")) {
      group.settings.whoCanChangeGroupInfo = whoCanChangeGroupInfo;
    }

    await group.save();

    // Populate member details for the response
    const updatedGroup = await Group.findById(groupId).populate({
      path: "members.userId",
      select: "fullName profilePic"
    });

    // Notify all group members about the update
    group.members.forEach(member => {
      io.to(`user_${member.userId}`).emit("groupUpdated", updatedGroup);
    });

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in updateGroupSettings: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get group messages
export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user._id;

    // Check if user is a member of the group
    const group = await Group.findOne({
      _id: groupId,
      "members.userId": userId
    });

    if (!group) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    // Get messages for the group
    const messages = await GroupMessage.find({ groupId })
      .populate("senderId", "fullName profilePic")
      .sort({ createdAt: 1 });

    // Mark messages as read by this user
    const unreadMessages = messages.filter(
      message => !message.readBy.includes(userId)
    );

    if (unreadMessages.length > 0) {
      await GroupMessage.updateMany(
        { 
          groupId,
          _id: { $in: unreadMessages.map(msg => msg._id) },
          readBy: { $ne: userId }
        },
        { $addToSet: { readBy: userId } }
      );
    }

    res.status(200).json(messages);
  } catch (error) {
    console.error("Error in getGroupMessages: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Send a message to a group
export const sendGroupMessage = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { text, image, video, document, documentName, audio, audioDuration } = req.body;
    const senderId = req.user._id;

    // Check if user is a member of the group
    const group = await Group.findOne({
      _id: groupId,
      "members.userId": senderId
    });

    if (!group) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    // Validate that at least one message content is provided
    if (!text && !image && !video && !document && !audio) {
      return res.status(400).json({ error: "Message cannot be empty" });
    }

    let imageUrl, videoUrl, documentUrl, audioUrl;
    const timestamp = new Date().getTime();

    // Upload media files to Cloudinary if provided
    if (image) {
      const uploadResponse = await cloudinary.uploader.upload(image, {
        public_id: `group_chat_images/${senderId}_${timestamp}`,
        overwrite: false
      });
      imageUrl = uploadResponse.secure_url;
    }

    if (video) {
      const uploadResponse = await cloudinary.uploader.upload(video, {
        resource_type: "video",
        public_id: `group_chat_videos/${senderId}_${timestamp}`,
        overwrite: false
      });
      videoUrl = uploadResponse.secure_url;
    }

    if (document) {
      const uploadResponse = await cloudinary.uploader.upload(document, {
        resource_type: "raw",
        public_id: `group_chat_documents/${senderId}_${timestamp}_${documentName}`,
        overwrite: false
      });
      documentUrl = uploadResponse.secure_url;
    }

    if (audio) {
      const uploadResponse = await cloudinary.uploader.upload(audio, {
        resource_type: "video", // Cloudinary uses "video" resource type for audio files
        public_id: `group_chat_audio/${senderId}_${timestamp}`,
        overwrite: false
      });
      audioUrl = uploadResponse.secure_url;
    }

    // Create the message
    const newMessage = new GroupMessage({
      senderId,
      groupId,
      text,
      image: imageUrl,
      video: videoUrl,
      document: documentUrl,
      documentName: documentName,
      audio: audioUrl,
      audioDuration: audioDuration,
      readBy: [senderId] // Mark as read by sender
    });

    await newMessage.save();

    // Populate sender details for the response
    const populatedMessage = await GroupMessage.findById(newMessage._id)
      .populate("senderId", "fullName profilePic");

    // Notify all group members about the new message
    group.members.forEach(member => {
      if (member.userId.toString() !== senderId.toString()) {
        io.to(`user_${member.userId}`).emit("newGroupMessage", {
          message: populatedMessage,
          group: {
            _id: group._id,
            name: group.name,
            profilePic: group.profilePic
          }
        });
      }
    });

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("Error in sendGroupMessage: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};