import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    profilePic: {
      type: String,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        role: {
          type: String,
          enum: ["admin", "member"],
          default: "member",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    settings: {
      whoCanAddMembers: {
        type: String,
        enum: ["admins", "all"],
        default: "admins",
      },
      whoCanChangeGroupInfo: {
        type: String,
        enum: ["admins", "all"],
        default: "admins",
      },
    },
  },
  { timestamps: true }
);

// Add the creator as an admin when a group is created
groupSchema.pre("save", function (next) {
  if (this.isNew) {
    // If this is a new group, add the creator as an admin
    const creatorExists = this.members.some(
      (member) => member.userId.toString() === this.createdBy.toString()
    );

    if (!creatorExists) {
      this.members.push({
        userId: this.createdBy,
        role: "admin",
        addedAt: new Date(),
      });
    }
  }
  next();
});

const Group = mongoose.model("Group", groupSchema);

export default Group;