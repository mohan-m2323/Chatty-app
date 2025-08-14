import { useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useGroupStore } from "../store/useGroupStore";
import { MessageSquare, Users } from "lucide-react";

import Sidebar from "../components/Sidebar";
import GroupSidebar from "../components/GroupSidebar";
import ChatContainer from "../components/ChatContainer";
import GroupChatContainer from "../components/GroupChatContainer";

const ChatPage = () => {
  const { selectedUser } = useChatStore();
  const { selectedGroup } = useGroupStore();
  const [activeTab, setActiveTab] = useState("chats"); // "chats" or "groups"

  return (
    <div className="h-screen pt-16 pb-0">
      <div className="container mx-auto h-full">
        <div className="flex h-full overflow-hidden rounded-lg border border-base-300 bg-base-200">
          {/* Tab Selector */}
          <div className="w-14 border-r border-base-300 flex flex-col items-center py-4 space-y-4">
            <button
              onClick={() => setActiveTab("chats")}
              className={`btn btn-circle ${activeTab === "chats" ? "btn-primary" : "btn-ghost"}`}
              title="Direct Messages"
            >
              <MessageSquare size={20} />
            </button>
            <button
              onClick={() => setActiveTab("groups")}
              className={`btn btn-circle ${activeTab === "groups" ? "btn-primary" : "btn-ghost"}`}
              title="Group Chats"
            >
              <Users size={20} />
            </button>
          </div>

          {/* Sidebar - Show either user list or group list */}
          {activeTab === "chats" ? <Sidebar /> : <GroupSidebar />}

          {/* Main Chat Area */}
          {selectedUser && activeTab === "chats" ? (
            <ChatContainer />
          ) : selectedGroup && activeTab === "groups" ? (
            <GroupChatContainer />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
              <div className="max-w-md">
                {activeTab === "chats" ? (
                  <>
                    <MessageSquare size={48} className="mx-auto mb-4 opacity-50" />
                    <h2 className="text-xl font-semibold mb-2">Your Messages</h2>
                    <p className="text-base-content/70">
                      Select a contact to start chatting or search for someone specific.
                    </p>
                  </>
                ) : (
                  <>
                    <Users size={48} className="mx-auto mb-4 opacity-50" />
                    <h2 className="text-xl font-semibold mb-2">Your Groups</h2>
                    <p className="text-base-content/70">
                      Select a group to start chatting or create a new group using the + button.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatPage;