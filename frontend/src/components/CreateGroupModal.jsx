import { useState } from "react";
import { useGroupStore } from "../store/useGroupStore";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { Camera, Check, Plus, X } from "lucide-react";
import toast from "react-hot-toast";

const CreateGroupModal = ({ isOpen, onClose }) => {
  const { createGroup, isCreatingGroup } = useGroupStore();
  const { authUser } = useAuthStore();
  const { users = [] } = useChatStore();
  const [groupData, setGroupData] = useState({
    name: "",
    description: "",
  });
  const [selectedImg, setSelectedImg] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);

  if (!isOpen) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setSelectedImg(reader.result);
    };
  };

  const handleCreateGroup = async () => {
    try {
      if (!groupData.name.trim()) {
        return toast.error("Group name is required");
      }

      const newGroupData = {
        name: groupData.name,
        description: groupData.description,
        members: selectedUsers,
      };

      if (selectedImg) {
        newGroupData.profilePic = selectedImg;
      }

      await createGroup(newGroupData);
      resetForm();
      onClose();
    } catch (error) {
      console.error("Error creating group:", error);
    }
  };

  const resetForm = () => {
    setGroupData({
      name: "",
      description: "",
    });
    setSelectedImg(null);
    setSelectedUsers([]);
  };

  const toggleUserSelection = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  // Filter out the current user
  const availableUsers = authUser && users ? users.filter(user => user._id !== authUser._id) : [];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-base-200 rounded-xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-base-300 flex justify-between items-center">
          <h3 className="text-lg font-semibold">Create New Group</h3>
          <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Group Image Upload */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <img
                src={selectedImg || "/avatar.png"}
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
              <span className="label-text">Group Name*</span>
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
              <span className="label-text">Description (Optional)</span>
            </label>
            <textarea
              className="textarea textarea-bordered w-full"
              value={groupData.description}
              onChange={(e) => setGroupData({ ...groupData, description: e.target.value })}
              placeholder="Enter group description"
              rows={3}
            />
          </div>

          {/* Select Members */}
          <div>
            <label className="label">
              <span className="label-text">Add Members</span>
              <span className="label-text-alt">{selectedUsers.length} selected</span>
            </label>
            <div className="max-h-40 overflow-y-auto border border-base-300 rounded-lg">
              {availableUsers.length > 0 ? (
                availableUsers.map((user) => (
                  <div 
                    key={user._id} 
                    className="flex items-center justify-between p-2 hover:bg-base-300 cursor-pointer"
                    onClick={() => toggleUserSelection(user._id)}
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
                <div className="p-3 text-center text-base-content/70">No users available</div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-base-300 flex justify-end gap-2">
          <button 
            onClick={() => {
              resetForm();
              onClose();
            }} 
            className="btn btn-sm btn-ghost"
          >
            Cancel
          </button>
          <button 
            onClick={handleCreateGroup} 
            className="btn btn-sm btn-primary gap-1"
            disabled={isCreatingGroup || !groupData.name.trim()}
          >
            {isCreatingGroup ? (
              <>
                <span className="loading loading-spinner loading-xs"></span>
                Creating...
              </>
            ) : (
              <>
                <Plus size={16} />
                Create Group
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGroupModal;