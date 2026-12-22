import mongoose, { Schema, Document, Model, Types } from "mongoose";

/**
 * A sign-in for the public portal, kept apart from the member record so password data never
 * travels with member lists, exports or admin forms. Members get theirs from an admin;
 * business owners and customers will register their own (kind "business" / "customer").
 */
export type AccountKind = "member" | "business" | "customer";

export interface IAccount extends Document {
  kind: AccountKind;
  /** What is typed to sign in: the member number without spaces (members) or an email. */
  login: string;
  member?: Types.ObjectId;
  passwordHash: string;
  /** Set when an admin gives out a password; the member must choose their own next. */
  mustChangePassword: boolean;
  disabled: boolean;
  sessionVersion: number; // bumped on password change or reset, signing out other devices
  failedLogins: number;
  lockUntil?: Date;
  lastLoginAt?: Date;
  readMessages: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const AccountSchema = new Schema<IAccount>(
  {
    kind: { type: String, enum: ["member", "business", "customer"], required: true },
    login: { type: String, required: true, unique: true, trim: true },
    member: { type: Schema.Types.ObjectId, ref: "Member", default: undefined },
    passwordHash: { type: String, required: true },
    mustChangePassword: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    sessionVersion: { type: Number, default: 0 },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date, default: undefined },
    lastLoginAt: { type: Date, default: undefined },
    readMessages: { type: [Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true },
);

AccountSchema.index({ member: 1 }, { unique: true, partialFilterExpression: { member: { $exists: true } } });

const Account: Model<IAccount> = mongoose.models.Account ?? mongoose.model<IAccount>("Account", AccountSchema);

export default Account;
