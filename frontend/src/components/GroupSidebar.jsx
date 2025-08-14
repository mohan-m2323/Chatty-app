import { useEffect, useState } from "react";
import { useGroupStore } from "../store/useGroupStore";
import { useChatStore } from "../store/useChatStore";
import { Plus, Users } from "lucide-react";
import CreateGroupModal from "./CreateGroupModal";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";

const GroupSidebar = () => {
  const { getGroups, groups, selectedGroup, setSelectedGroup, isGroupsLoading } = useGroupStore();
  const { getUsers } = useChatStore();
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);

  useEffect(() => {
    getGroups();
    // Fetch users for the create group modal
    getUsers();
  }, [getGroups, getUsers]);

  const handleOpenCreateGroupModal = () => {
    // Ensure users are loaded before opening the modal
    getUsers().then(() => {
      setShowCreateGroupModal(true);
    });
  };

  if (isGroupsLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
      <div className="border-b border-base-300 w-full p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-6" />
            <span className="font-medium hidden lg:block">Groups</span>
          </div>
          <button 
            onClick={handleOpenCreateGroupModal}
            className="btn btn-sm btn-ghost btn-circle"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="overflow-y-auto w-full py-3">
        {groups.length > 0 ? (
          groups.map((group) => (
            <button
              key={group._id}
              onClick={() => setSelectedGroup(group)}
              className={`
                w-full p-3 flex items-center gap-3
                hover:bg-base-300 transition-colors
                ${selectedGroup?._id === group._id ? "bg-base-300 ring-1 ring-base-300" : ""}
              `}
            >
              <div className="relative mx-auto lg:mx-0">
                <img
                  src={group.profilePic || "/avatar.png"}
                  alt={group.name}
                  className="size-12 object-cover rounded-full"
                />
              </div>
              <div className="hidden lg:block overflow-hidden">
                <h3 className="font-medium truncate">{group.name}</h3>
                <p className="text-xs text-base-content/70 truncate">
                  {group.members.length} members
                </p>
              </div>
            </button>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-base-content/50">
            <Users size={40} className="mb-2 opacity-50" />
            <p className="text-sm hidden lg:block">No groups yet</p>
            <button 
              onClick={handleOpenCreateGroupModal}
              className="btn btn-sm btn-outline mt-3"
            >
              Create Group
            </button>
          </div>
        )}
      </div>

      {showCreateGroupModal && (
        <CreateGroupModal 
          isOpen={showCreateGroupModal} 
          onClose={() => setShowCreateGroupModal(false)} 
        />
      )}
    </aside>
  );
};

export default GroupSidebar;