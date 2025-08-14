import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
    },
    image: {
      type: String,
    },
    video: {
      type: String,
    },
    document: {
      type: String,
    },
    documentName: {
      type: String,
      required: function() {
        return Boolean(this.document);
      }
    },
    audio: {
      type: String,
    },
    audioDuration: {
      type: Number,
      required: function() {
        return Boolean(this.audio);
      }
    }
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
