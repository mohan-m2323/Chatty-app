import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useGroupStore = create((set, get) => ({
  groups: [],
  selectedGroup: null,
  groupMessages: [],
  isGroupsLoading: false,
  isGroupMessagesLoading: false,
  isCreatingGroup: false,
  isUpdatingGroup: false,

  // Get all groups for the current user
  getGroups: async () => {
    set({ isGroupsLoading: true });
    try {
      const res = await axiosInstance.get("/groups");
      set({ groups: res.data });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to fetch groups");
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  // Get messages for a specific group
  getGroupMessages: async (groupId) => {
    set({ isGroupMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/groups/${groupId}/messages`);
      set({ groupMessages: res.data });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to fetch group messages");
    } finally {
      set({ isGroupMessagesLoading: false });
    }
  },

  // Send a message to the selected group
  sendGroupMessage: async (messageData) => {
    const { selectedGroup, groupMessages } = get();
    try {
      const res = await axiosInstance.post(`/groups/${selectedGroup._id}/messages`, messageData);
      if (res && res.data) {
        set({ groupMessages: [...groupMessages, res.data] });
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 
        (error.message === 'Network Error' ? 'Unable to connect to server' : 'Failed to send message');
      toast.error(errorMessage);
      throw error;
    }
  },

  // Create a new group
  createGroup: async (groupData) => {
    set({ isCreatingGroup: true });
    try {
      const res = await axiosInstance.post("/groups", groupData);
      set(state => ({ 
        groups: [...state.groups, res.data],
        selectedGroup: res.data
      }));
      toast.success("Group created successfully");
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to create group");
      throw error;
    } finally {
      set({ isCreatingGroup: false });
    }
  },

  // Update group information
  updateGroup: async (groupId, updateData) => {
    set({ isUpdatingGroup: true });
    try {
      const res = await axiosInstance.put(`/groups/${groupId}`, updateData);
      set(state => ({
        groups: state.groups.map(group => 
          group._id === groupId ? res.data : group
        ),
        selectedGroup: state.selectedGroup?._id === groupId ? res.data : state.selectedGroup
      }));
      toast.success("Group updated successfully");
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to update group");
      throw error;
    } finally {
      set({ isUpdatingGroup: false });
    }
  },

  // Add members to a group
  addGroupMembers: async (groupId, memberIds) => {
    try {
      const res = await axiosInstance.post(`/groups/${groupId}/members`, { members: memberIds });
      set(state => ({
        groups: state.groups.map(group => 
          group._id === groupId ? res.data : group
        ),
        selectedGroup: state.selectedGroup?._id === groupId ? res.data : state.selectedGroup
      }));
      toast.success("Members added successfully");
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to add members");
      throw error;
    }
  },

  // Remove a member from a group
  removeGroupMember: async (groupId, memberId) => {
    try {
      const res = await axiosInstance.delete(`/groups/${groupId}/members/${memberId}`);
      set(state => ({
        groups: state.groups.map(group => 
          group._id === groupId ? res.data : group
        ),
        selectedGroup: state.selectedGroup?._id === groupId ? res.data : state.selectedGroup
      }));
      toast.success("Member removed successfully");
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to remove member");
      throw error;
    }
  },

  // Change a member's role (promote/demote)
  changeGroupMemberRole: async (groupId, memberId, role) => {
    try {
      const res = await axiosInstance.put(`/groups/${groupId}/members/${memberId}/role`, { role });
      set(state => ({
        groups: state.groups.map(group => 
          group._id === groupId ? res.data : group
        ),
        selectedGroup: state.selectedGroup?._id === groupId ? res.data : state.selectedGroup
      }));
      toast.success(`Member ${role === 'admin' ? 'promoted to admin' : 'demoted to member'}`);
      return res.data;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to change member role");
      throw error;
    }
  },

  // Subscribe to group messages via socket
  subscribeToGroupMessages: () => {
    const socket = useAuthStore.getState().socket;

    socket.on("newGroupMessage", (newMessage) => {
      const { selectedGroup, groupMessages } = get();
      if (selectedGroup && newMessage.groupId === selectedGroup._id) {
        set({
          groupMessages: [...groupMessages, newMessage],
        });
      }
    });

    socket.on("groupUpdated", (updatedGroup) => {
      set(state => ({
        groups: state.groups.map(group => 
          group._id === updatedGroup._id ? updatedGroup : group
        ),
        selectedGroup: state.selectedGroup?._id === updatedGroup._id ? updatedGroup : state.selectedGroup
      }));
    });

    socket.on("addedToGroup", (group) => {
      set(state => ({
        groups: [...state.groups.filter(g => g._id !== group._id), group]
      }));
      toast.success(`You've been added to ${group.name}`);
    });

    socket.on("removedFromGroup", (groupId) => {
      set(state => ({
        groups: state.groups.filter(group => group._id !== groupId),
        selectedGroup: state.selectedGroup?._id === groupId ? null : state.selectedGroup
      }));
      toast.info("You've been removed from a group");
    });
  },

  // Unsubscribe from group messages
  unsubscribeFromGroupMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newGroupMessage");
    socket.off("groupUpdated");
    socket.off("addedToGroup");
    socket.off("removedFromGroup");
  },

  // Set the selected group
  setSelectedGroup: (group) => set({ selectedGroup: group }),

  // Clear the selected group
  clearSelectedGroup: () => set({ selectedGroup: null, groupMessages: [] }),
}));