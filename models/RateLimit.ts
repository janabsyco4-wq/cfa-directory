import mongoose, { Schema, Model } from "mongoose";

/** Attempts from one internet address in one time window. MongoDB deletes them when they expire. */
export interface IRateLimit {
  _id: string;
  n: number;
  expiresAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>({
  _id: { type: String, required: true },
  n: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

const RateLimit: Model<IRateLimit> = mongoose.models.RateLimit ?? mongoose.model<IRateLimit>("RateLimit", RateLimitSchema);

export default RateLimit;
