import { useGroupStore } from "../store/useGroupStore";
import { useEffect, useRef, useState } from "react";
import { FileText, Pause, Play, Users } from "lucide-react";

import GroupChatHeader from "./GroupChatHeader";
import GroupMessageInput from "./GroupMessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";

const GroupChatContainer = () => {
  const {
    groupMessages,
    getGroupMessages,
    isGroupMessagesLoading,
    selectedGroup,
    subscribeToGroupMessages,
    unsubscribeFromGroupMessages,
  } = useGroupStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (selectedGroup) {
      getGroupMessages(selectedGroup._id);
      subscribeToGroupMessages();
    }

    return () => unsubscribeFromGroupMessages();
  }, [selectedGroup?._id, getGroupMessages, subscribeToGroupMessages, unsubscribeFromGroupMessages]);

  useEffect(() => {
    if (messageEndRef.current && groupMessages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [groupMessages]);

  if (isGroupMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <GroupChatHeader />
        <MessageSkeleton />
        <GroupMessageInput />
      </div>
    );
  }

  // Find member details by senderId
  const getMemberDetails = (senderId) => {
    if (senderId === authUser._id) return authUser;
    
    const member = selectedGroup?.members.find(m => m.userId._id === senderId);
    return member?.userId || { fullName: "Unknown", profilePic: "/avatar.png" };
  };

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <GroupChatHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {groupMessages.map((message) => {
          const isCurrentUser = message.senderId === authUser._id;
          const sender = getMemberDetails(message.senderId);
          
          return (
            <div
              key={message._id}
              className={`chat ${isCurrentUser ? "chat-end" : "chat-start"}`}
            >
              <div className="chat-image avatar">
                <div className="size-10 rounded-full border">
                  <img
                    src={sender.profilePic || "/avatar.png"}
                    alt="profile pic"
                  />
                </div>
              </div>
              <div className="chat-header mb-1">
                {!isCurrentUser && (
                  <span className="font-medium mr-2">{sender.fullName}</span>
                )}
                <time className="text-xs opacity-50 ml-1">
                  {formatMessageTime(message.createdAt)}
                </time>
              </div>
              <div className="chat-bubble flex flex-col bg-gradient-to-r from-primary to-secondary">
                {message.image && (
                  <div className="bg-base-100/10 p-2 rounded-lg mb-2">
                    <img
                      src={message.image}
                      alt="Attachment"
                      className="sm:max-w-[200px] rounded-md"
                    />
                    <a
                      href={message.image}
                      download
                      className="btn btn-xs btn-ghost mt-2 w-full hover:bg-base-100/20"
                    >
                      Download Image
                    </a>
                  </div>
                )}
                {message.video && (
                  <div className="bg-base-100/10 p-2 rounded-lg mb-2">
                    <video
                      src={message.video}
                      controls
                      className="sm:max-w-[300px] rounded-md"
                    />
                    <a
                      href={message.video}
                      download
                      className="btn btn-xs btn-ghost mt-2 w-full hover:bg-base-100/20"
                    >
                      Download Video
                    </a>
                  </div>
                )}
                {message.document && (
                  <div className="bg-base-100/10 p-2 rounded-lg mb-2 flex flex-col">
                    <a
                      href={message.document}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 hover:text-base-100 transition-colors"
                    >
                      <FileText size={20} />
                      <span>{message.documentName || "View Document"}</span>
                    </a>
                    <a
                      href={message.document}
                      download={message.documentName}
                      className="btn btn-xs btn-ghost mt-2 hover:bg-base-100/20"
                      onClick={(e) => {
                        e.preventDefault();
                        const link = document.createElement('a');
                        link.href = message.document;
                        link.download = message.documentName;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      }}
                    >
                      Download Document
                    </a>
                  </div>
                )}
                {message.audio && (
                  <div className="bg-base-100/10 p-2 rounded-lg mb-2 flex flex-col">
                    <AudioPlayer 
                      audioUrl={message.audio} 
                      duration={message.audioDuration} 
                    />
                    <a
                      href={message.audio}
                      download
                      className="btn btn-xs btn-ghost mt-2 hover:bg-base-100/20"
                    >
                      Download Audio
                    </a>
                  </div>
                )}
                {message.text && <span className="text-base-100">{message.text}</span>}
              </div>
            </div>
          );
        })}
        <div ref={messageEndRef} />
      </div>

      <GroupMessageInput />
    </div>
  );
};

const AudioPlayer = ({ audioUrl, duration }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef(null);
  
  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  };

  const handleSeek = (e) => {
    const seekTime = parseFloat(e.target.value);
    setCurrentTime(seekTime);
    if (audioRef.current) {
      audioRef.current.currentTime = seekTime;
    }
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  return (
    <div className="flex flex-col w-full">
      <audio 
        ref={audioRef} 
        src={audioUrl} 
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        className="hidden"
      />
      <div className="flex items-center gap-2 mb-1">
        <button 
          onClick={togglePlayPause}
          className="btn btn-xs btn-circle btn-ghost"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="text-xs text-base-100">
          {formatTime(currentTime)} / {formatTime(duration || 0)}
        </div>
      </div>
      <div className="w-full flex items-center">
        <input
          type="range"
          min="0"
          max={duration || 0}
          value={currentTime}
          onChange={handleSeek}
          className="range range-xs range-primary flex-1"
          step="0.01"
        />
      </div>
    </div>
  );
};

export default GroupChatContainer;