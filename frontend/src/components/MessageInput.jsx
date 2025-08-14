import { useRef, useState, useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import { Pin, Send, X, FileText, Video, Smile, Mic } from "lucide-react";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import toast from "react-hot-toast";
import VoiceRecorder from "./VoiceRecorder";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [filePreview, setFilePreview] = useState(null);
  const [fileType, setFileType] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const fileInputRef = useRef(null);
  const textInputRef = useRef(null);
  const { sendMessage } = useChatStore();

  const handleTextChange = (e) => {
    setText(e.target.value);
    setCursorPosition(e.target.selectionStart);
  };

  const insertEmoji = (emoji) => {
    const start = text.slice(0, cursorPosition);
    const end = text.slice(cursorPosition);
    setText(start + emoji.native + end);
    setShowEmojiPicker(false);
    setTimeout(() => {
      if (textInputRef.current) {
        textInputRef.current.focus();
        const newPosition = cursorPosition + emoji.native.length;
        textInputRef.current.setSelectionRange(newPosition, newPosition);
        setCursorPosition(newPosition);
      }
    }, 0);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showEmojiPicker && !event.target.closest('.emoji-picker-container')) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showEmojiPicker]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    const isDocument = file.type.match(/(pdf|doc|docx|txt|xls|xlsx)$/);

    if (!isImage && !isVideo && !isDocument) {
      toast.error("Please select an image, video, or document file");
      return;
    }

    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      toast.error("File size should be less than 50MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result;
      setFilePreview(base64Data);
      setFileType(isImage ? "image" : isVideo ? "video" : "document");
    };
    reader.readAsDataURL(file);
  };

  const removeFile = () => {
    setFilePreview(null);
    setFileType(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAudioRecorded = (audioData) => {
    // Send the audio message
    handleSendAudioMessage(audioData);
    // Hide the voice recorder
    setShowVoiceRecorder(false);
  };

  const handleSendAudioMessage = async (audioData) => {
    try {
      const messageData = {
        audio: audioData.audio,
        audioDuration: audioData.audioDuration
      };
      
      await sendMessage(messageData);
    } catch (error) {
      console.error("Error sending audio message:", error);
      toast.error("Failed to send audio message");
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() && !filePreview) return;

    try {
      const messageData = {
        text: text.trim(),
        [fileType]: filePreview,
      };
      
      if (fileType === "document" && fileInputRef.current?.files[0]) {
        messageData.documentName = fileInputRef.current.files[0].name;
      }

      await sendMessage(messageData);
      setText("");
      setFilePreview(null);
      setFileType(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <form onSubmit={handleSendMessage} className="p-4 border-t">
      {filePreview && (
        <div className="mb-2 relative inline-block">
          {fileType === "image" && (
            <img
              src={filePreview}
              alt="Preview"
              className="max-h-32 rounded-md"
            />
          )}
          {fileType === "video" && (
            <video
              src={filePreview}
              className="max-h-32 rounded-md"
              controls
            />
          )}
          {fileType === "document" && (
            <div className="flex items-center space-x-2 bg-base-200 p-2 rounded-md">
              <FileText size={24} />
              <span>{fileInputRef.current?.files[0]?.name}</span>
            </div>
          )}
          <button
            type="button"
            onClick={removeFile}
            className="absolute -top-2 -right-2 bg-error text-white rounded-full p-1"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        {showVoiceRecorder ? (
          <VoiceRecorder 
            onAudioRecorded={handleAudioRecorded} 
            onCancel={() => setShowVoiceRecorder(false)} 
          />
        ) : (
          <>
            <input
              type="text"
              value={text}
              onChange={handleTextChange}
              placeholder="Type a message"
              className="flex-1 input input-bordered"
              ref={textInputRef}
            />

            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowEmojiPicker(!showEmojiPicker);
                }}
                className="btn btn-circle btn-ghost"
              >
                <Smile size={24} />
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-full right-0 mb-2 emoji-picker-container z-50" onClick={(e) => e.stopPropagation()}>
                  <Picker data={data} onEmojiSelect={insertEmoji} />
                </div>
              )}
            </div>

            <input
              type="file"
              onChange={handleFileChange}
              className="hidden"
              ref={fileInputRef}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-circle btn-ghost"
            >
              <Pin size={24} />
            </button>

            <button
              type="button"
              onClick={() => setShowVoiceRecorder(true)}
              className="btn btn-circle btn-ghost"
            >
              <Mic size={24} />
            </button>

            <button type="submit" className="btn btn-circle btn-ghost">
              <Send size={24} />
            </button>
          </>
        )}
      </div>
    </form>
  );
};

export default MessageInput;
