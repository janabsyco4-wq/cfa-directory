import mongoose, { Schema, Document, Model, Types } from "mongoose";

/**
 * A message from the Chamber to portal users, shown in their inbox. The audience says who
 * gets it: every member, one membership category, one district, or a single member.
 */
export type MessageAudience = "all" | "category" | "district" | "member";

export interface IMessage extends Document {
  title: string;
  body: string;
  audience: MessageAudience;
  /** The category or district name for those audiences. */
  value: string;
  member?: Types.ObjectId;
  sentBy: string;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    audience: { type: String, enum: ["all", "category", "district", "member"], required: true },
    value: { type: String, default: "" },
    member: { type: Schema.Types.ObjectId, ref: "Member", default: undefined },
    sentBy: { type: String, default: "" },
  },
  { timestamps: true },
);

MessageSchema.index({ createdAt: -1 });

const Message: Model<IMessage> = mongoose.models.Message ?? mongoose.model<IMessage>("Message", MessageSchema);

export default Message;
