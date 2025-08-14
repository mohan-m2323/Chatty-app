import { Users, X, Settings } from "lucide-react";
import { useGroupStore } from "../store/useGroupStore";
import { useState } from "react";
import GroupInfoModal from "./GroupInfoModal";

const GroupChatHeader = () => {
  const { selectedGroup, clearSelectedGroup } = useGroupStore();
  const [showGroupInfo, setShowGroupInfo] = useState(false);

  if (!selectedGroup) return null;

  const memberCount = selectedGroup.members.length;
  const adminCount = selectedGroup.members.filter(m => m.role === "admin").length;

  return (
    <>
      <div className="p-2.5 border-b border-base-300">
        <div className="flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer" 
            onClick={() => setShowGroupInfo(true)}
          >
            {/* Group Avatar */}
            <div className="avatar">
              <div className="size-10 rounded-full relative">
                <img 
                  src={selectedGroup.profilePic || "/avatar.png"} 
                  alt={selectedGroup.name} 
                />
              </div>
            </div>

            {/* Group info */}
            <div>
              <h3 className="font-medium">{selectedGroup.name}</h3>
              <p className="text-sm text-base-content/70 flex items-center gap-1">
                <Users size={14} />
                <span>{memberCount} members</span>
                <span className="text-xs">({adminCount} admin{adminCount !== 1 ? "s" : ""})</span>
              </p>
            </div>
          </div>

          {/* Close button */}
          <div className="flex items-center gap-2">
            <button 
              className="btn btn-sm btn-ghost btn-circle"
              onClick={() => setShowGroupInfo(true)}
            >
              <Settings size={18} />
            </button>
            <button 
              className="btn btn-sm btn-ghost btn-circle"
              onClick={() => clearSelectedGroup()}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>

      {showGroupInfo && (
        <GroupInfoModal 
          isOpen={showGroupInfo} 
          onClose={() => setShowGroupInfo(false)} 
        />
      )}
    </>
  );
};

export default GroupChatHeader;