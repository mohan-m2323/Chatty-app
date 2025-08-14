import { useState, useEffect } from "react";
import { useGroupStore } from "../store/useGroupStore";
import { useAuthStore } from "../store/useAuthStore";
import { Camera, Check, ChevronDown, ChevronUp, Edit, Plus, Shield, Trash, UserMinus, UserPlus, X } from "lucide-react";
import toast from "react-hot-toast";

const GroupInfoModal = ({ isOpen, onClose }) => {
  const { selectedGroup, updateGroup, addGroupMembers, removeGroupMember, changeGroupMemberRole } = useGroupStore();
  const { authUser, users } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [groupData, setGroupData] = useState({
    name: "",
    description: "",
    profilePic: ""
  });
  const [selectedImg, setSelectedImg] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [expandedSection, setExpandedSection] = useState("members"); // "members" or "admins"

  // Check if current user is an admin
  const isAdmin = selectedGroup?.members.some(
    member => member.userId._id === authUser._id && member.role === "admin"
  );

  useEffect(() => {
    if (selectedGroup) {
      setGroupData({
        name: selectedGroup.name,
        description: selectedGroup.description || "",
        profilePic: selectedGroup.profilePic || ""
      });
    }
  }, [selectedGroup]);

  if (!isOpen || !selectedGroup) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setSelectedImg(reader.result);
    };
  };

  const handleSaveChanges = async () => {
    try {
      if (!groupData.name.trim()) {
        return toast.error("Group name is required");
      }

      const updateData = {
        name: groupData.name,
        description: groupData.description,
      };

      if (selectedImg) {
        updateData.profilePic = selectedImg;
      }

      await updateGroup(selectedGroup._id, updateData);
      setIsEditing(false);
      setSelectedImg(null);
    } catch (error) {
      console.error("Error updating group:", error);
    }
  };

  const handleAddMembers = async () => {
    if (selectedUsers.length === 0) {
      return toast.error("Please select at least one user");
    }

    try {
      await addGroupMembers(selectedGroup._id, selectedUsers);
      setSelectedUsers([]);
      setShowAddMembers(false);
    } catch (error) {
      console.error("Error adding members:", error);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await removeGroupMember(selectedGroup._id, memberId);
    } catch (error) {
      console.error("Error removing member:", error);
    }
  };

  const handleToggleRole = async (memberId, currentRole) => {
    try {
      const newRole = currentRole === "admin" ? "member" : "admin";
      await changeGroupMemberRole(selectedGroup._id, memberId, newRole);
    } catch (error) {
      console.error("Error changing member role:", error);
    }
  };

  // Filter out users who are already members
  const availableUsers = users.filter(user => 
    !selectedGroup.members.some(member => member.userId._id === user._id)
  );

  // Separate members and admins
  const admins = selectedGroup.members.filter(member => member.role === "admin");
  const regularMembers = selectedGroup.members.filter(member => member.role === "member");

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-base-200 rounded-xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-base-300 flex justify-between items-center">
          <h3 className="text-lg font-semibold">Group Information</h3>
          <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {isEditing ? (
            /* Edit Mode */
            <div className="space-y-4">
              {/* Group Image Upload */}
              <div className="flex flex-col items-center">
                <div className="relative">
                  <img
                    src={selectedImg || groupData.profilePic || "/avatar.png"}
                    alt="Group"
                    className="w-24 h-24 rounded-full object-cover"
                  />
                  <label
                    htmlFor="group-image-upload"
                    className="absolute bottom-0 right-0 bg-primary p-1.5 rounded-full cursor-pointer"
                  >
                    <Camera size={16} className="text-primary-content" />
                    <input
                      type="file"
                      id="group-image-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
              </div>

              {/* Group Name */}
              <div>
                <label className="label">
                  <span className="label-text">Group Name</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={groupData.name}
                  onChange={(e) => setGroupData({ ...groupData, name: e.target.value })}
                  placeholder="Enter group name"
                />
              </div>

              {/* Group Description */}
              <div>
                <label className="label">
                  <span className="label-text">Description</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={groupData.description}
                  onChange={(e) => setGroupData({ ...groupData, description: e.target.value })}
                  placeholder="Enter group description"
                  rows={3}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setSelectedImg(null);
                    setGroupData({
                      name: selectedGroup.name,
                      description: selectedGroup.description || "",
                      profilePic: selectedGroup.profilePic || ""
                    });
                  }}
                  className="btn btn-sm btn-ghost"
                >
                  Cancel
                </button>
                <button onClick={handleSaveChanges} className="btn btn-sm btn-primary">
                  Save Changes
                </button>
              </div>
            </div>
          ) : (
            /* View Mode */
            <div className="space-y-6">
              {/* Group Info */}
              <div className="flex flex-col items-center text-center">
                <img
                  src={selectedGroup.profilePic || "/avatar.png"}
                  alt={selectedGroup.name}
                  className="w-24 h-24 rounded-full object-cover mb-2"
                />
                <h3 className="text-xl font-semibold">{selectedGroup.name}</h3>
                {selectedGroup.description && (
                  <p className="text-sm text-base-content/70 mt-1">{selectedGroup.description}</p>
                )}
                {isAdmin && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="btn btn-sm btn-ghost gap-1 mt-2"
                  >
                    <Edit size={16} />
                    Edit Group
                  </button>
                )}
              </div>

              {/* Group Members */}
              <div className="space-y-2">
                {/* Admins Section */}
                <div className="border border-base-300 rounded-lg overflow-hidden">
                  <button
                    className="w-full p-3 flex justify-between items-center bg-base-300"
                    onClick={() => setExpandedSection(expandedSection === "admins" ? null : "admins")}
                  >
                    <div className="flex items-center gap-2">
                      <Shield size={16} />
                      <span className="font-medium">Admins ({admins.length})</span>
                    </div>
                    {expandedSection === "admins" ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {expandedSection === "admins" && (
                    <div className="p-2 space-y-1">
                      {admins.map((member) => (
                        <div key={member.userId._id} className="flex items-center justify-between p-2 hover:bg-base-300 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="avatar">
                              <div className="w-8 h-8 rounded-full">
                                <img src={member.userId.profilePic || "/avatar.png"} alt={member.userId.fullName} />
                              </div>
                            </div>
                            <div>
                              <p className="font-medium">{member.userId.fullName}</p>
                              <p className="text-xs text-base-content/70">Admin</p>
                            </div>
                          </div>
                          {isAdmin && member.userId._id !== authUser._id && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleToggleRole(member.userId._id, "admin")}
                                className="btn btn-xs btn-ghost tooltip"
                                data-tip="Demote to Member"
                              >
                                <UserMinus size={14} />
                              </button>
                              <button
                                onClick={() => handleRemoveMember(member.userId._id)}
                                className="btn btn-xs btn-ghost text-error tooltip"
                                data-tip="Remove from Group"
                              >
                                <Trash size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Members Section */}
                <div className="border border-base-300 rounded-lg overflow-hidden">
                  <button
                    className="w-full p-3 flex justify-between items-center bg-base-300"
                    onClick={() => setExpandedSection(expandedSection === "members" ? null : "members")}
                  >
                    <div className="flex items-center gap-2">
                      <UserPlus size={16} />
                      <span className="font-medium">Members ({regularMembers.length})</span>
                    </div>
                    {expandedSection === "members" ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {expandedSection === "members" && (
                    <div className="p-2 space-y-1">
                      {regularMembers.map((member) => (
                        <div key={member.userId._id} className="flex items-center justify-between p-2 hover:bg-base-300 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="avatar">
                              <div className="w-8 h-8 rounded-full">
                                <img src={member.userId.profilePic || "/avatar.png"} alt={member.userId.fullName} />
                              </div>
                            </div>
                            <div>
                              <p className="font-medium">{member.userId.fullName}</p>
                              <p className="text-xs text-base-content/70">Member</p>
                            </div>
                          </div>
                          {isAdmin && (
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleToggleRole(member.userId._id, "member")}
                                className="btn btn-xs btn-ghost tooltip"
                                data-tip="Promote to Admin"
                              >
                                <Shield size={14} />
                              </button>
                              <button
                                onClick={() => handleRemoveMember(member.userId._id)}
                                className="btn btn-xs btn-ghost text-error tooltip"
                                data-tip="Remove from Group"
                              >
                                <Trash size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Add Members Button (for admins) */}
                      {isAdmin && (
                        <div className="pt-2">
                          <button
                            onClick={() => setShowAddMembers(true)}
                            className="btn btn-sm btn-outline w-full gap-1"
                          >
                            <Plus size={16} />
                            Add Members
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Add Members UI */}
              {showAddMembers && (
                <div className="mt-4 border border-base-300 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium">Add Members</h4>
                    <button
                      onClick={() => {
                        setShowAddMembers(false);
                        setSelectedUsers([]);
                      }}
                      className="btn btn-xs btn-ghost"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {availableUsers.length > 0 ? (
                      availableUsers.map((user) => (
                        <div 
                          key={user._id} 
                          className="flex items-center justify-between p-2 hover:bg-base-300 cursor-pointer"
                          onClick={() => setSelectedUsers(prev => 
                            prev.includes(user._id) 
                              ? prev.filter(id => id !== user._id)
                              : [...prev, user._id]
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <div className="avatar">
                              <div className="w-8 h-8 rounded-full">
                                <img src={user.profilePic || "/avatar.png"} alt={user.fullName} />
                              </div>
                            </div>
                            <span>{user.fullName}</span>
                          </div>
                          {selectedUsers.includes(user._id) && (
                            <Check size={16} className="text-primary" />
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-center text-base-content/70">No users available to add</div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 mt-3">
                    <button
                      onClick={() => {
                        setShowAddMembers(false);
                        setSelectedUsers([]);
                      }}
                      className="btn btn-sm btn-ghost"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddMembers}
                      className="btn btn-sm btn-primary"
                      disabled={selectedUsers.length === 0}
                    >
                      Add Selected
                    </button>
                  </div>
                </div>
              )}

              {/* Leave Group Option */}
              <div className="mt-6 pt-4 border-t border-base-300">
                <button
                  onClick={() => handleRemoveMember(authUser._id)}
                  className="btn btn-sm btn-outline btn-error w-full"
                >
                  Leave Group
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupInfoModal;