import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error("Please define the MONGODB_URI environment variable in .env.local");
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Extend globalThis to cache the connection across hot-reloads in development
declare global {
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global._mongooseCache ?? { conn: null, promise: null };
global._mongooseCache = cached;

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      // This PC's internet can take 6-8 s just to find the database, so wait longer when running locally.
      serverSelectionTimeoutMS: process.env.NODE_ENV === "development" ? 45000 : 10000,
    });
  }

  cached.conn = await cached.promise.catch((err) => {
    // Drop the failed attempt so the next request retries instead of reusing the rejection.
    cached.promise = null;
    throw err;
  });
  return cached.conn;
}
