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

/**
 * Produce a safe, credential-free error summary for logs and health checks.
 */
export function classifyMongoError(error) {
  const msg = String(error?.message || "");
  if (/querySrv|ENOTFOUND.*_mongodb\._tcp/i.test(msg)) {
    return {
      code: "SRV_DNS_ERROR",
      safeMessage:
        "SRV DNS lookup failed. Verify MONGODB_URI hostname and DNS access to MongoDB Atlas.",
    };
  }
  if (/authentication failed|bad auth|auth failed/i.test(msg)) {
    return {
      code: "AUTH_ERROR",
      safeMessage: "Database authentication failed. Check MONGODB_URI credentials.",
    };
  }
  if (/timed? ?out|ECONNREFUSED|ECONNRESET|Server selection/i.test(msg)) {
    return {
      code: "NETWORK_TIMEOUT",
      safeMessage:
        "Database connection timed out. Check MongoDB Atlas Network Access (allow Vercel deployment egress).",
    };
  }
  return {
    code: "CONNECTION_ERROR",
    safeMessage: "Database connection failed.",
  };
}

function getConnectionOptions() {
  return {
    bufferCommands: false,
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 20000,
    maxIdleTimeMS: 60000,
  };
}

/**
 * Connect to MongoDB using a global cached Mongoose promise.
 * Safe for Next.js dev hot reload and Vercel Node.js serverless warm reuse.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    const err = new Error("MONGODB_URI is missing from environment variables.");
    cached.lastError = {
      code: "MISSING_URI",
      message: err.message,
      at: new Date().toISOString(),
    };
    throw err;
  }

  // Reuse an active healthy connection across requests and concurrent invocations.
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // If a previously established connection dropped, reset cached state so we reconnect cleanly.
  if (cached.conn && mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, getConnectionOptions())
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
    cached.lastConnectedAt = new Date().toISOString();
    cached.lastError = null;
    return cached.conn;
  } catch (error) {
    // Clear failed promise so subsequent requests can recover after transient failures.
    cached.promise = null;
    cached.conn = null;
    const classified = classifyMongoError(error);
    cached.lastError = {
      code: classified.code,
      message: classified.safeMessage,
      at: new Date().toISOString(),
    };
    throw error;
  }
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
