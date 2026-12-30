import mongoose from "mongoose";

let cached = globalThis.__gadaaMongoose;

if (!cached) {
  cached = globalThis.__gadaaMongoose = {
    conn: null,
    promise: null,
    lastConnectedAt: null,
    lastError: null,
  };
}

export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    const err = new Error("MONGODB_URI is missing from environment variables.");
    cached.lastError = { message: err.message, at: new Date().toISOString() };
    throw err;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    cached.conn = await cached.promise;
    cached.lastConnectedAt = new Date().toISOString();
    cached.lastError = null;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    cached.lastError = {
      message: "Database connection failed.",
      at: new Date().toISOString(),
    };
    throw error;
  }

  return cached.conn;
}

export async function connectToUri(uri) {
  if (!uri) {
    throw new Error("A MongoDB connection URI is required.");
  }

  const conn = await mongoose
    .createConnection(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    })
    .asPromise();

  return conn;
}

export function getMongoTelemetry() {
  return {
    readyState: mongoose.connection.readyState,
    dbName: mongoose.connection.readyState === 1 ? mongoose.connection.name : null,
    lastConnectedAt: cached.lastConnectedAt,
    lastError: cached.lastError,
  };
}
