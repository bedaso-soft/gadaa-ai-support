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

function isCloudflareWorkersRuntime() {
  return (
    typeof globalThis.WebSocketPair !== "undefined" ||
    (typeof globalThis.navigator?.userAgent === "string" &&
      globalThis.navigator.userAgent.includes("Cloudflare-Workers"))
  );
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
        "SRV DNS lookup failed. On Cloudflare Workers, use MongoDB Atlas's standard mongodb:// connection string instead of mongodb+srv://.",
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
        "Database connection timed out. Check MongoDB Atlas Network Access (allow Cloudflare Workers egress).",
    };
  }
  if (/Cannot perform I\/O on behalf of a different request/i.test(msg)) {
    return {
      code: "CROSS_REQUEST_IO",
      safeMessage: "Stale database socket across Worker requests; connection reset required.",
    };
  }
  return {
    code: "CONNECTION_ERROR",
    safeMessage: "Database connection failed.",
  };
}

async function openConnection(mongoUri) {
  const isWorkers = isCloudflareWorkersRuntime();
  return await mongoose.connect(mongoUri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: isWorkers ? 5000 : 8000,
    connectTimeoutMS: isWorkers ? 5000 : 10000,
    socketTimeoutMS: 20000,
    maxPoolSize: isWorkers ? 1 : 5,
  });
}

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

  // On Cloudflare Workers, warn once if using mongodb+srv:// which can fail DNS SRV lookups.
  if (isCloudflareWorkersRuntime() && mongoUri.startsWith("mongodb+srv://")) {
    console.warn(
      "MONGODB_URI uses mongodb+srv:// on Cloudflare Workers; if SRV lookups fail, switch to the standard mongodb:// connection string from MongoDB Atlas."
    );
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = openConnection(mongoUri);
  }

  try {
    cached.conn = await cached.promise;
    cached.lastConnectedAt = new Date().toISOString();
    cached.lastError = null;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    const classified = classifyMongoError(error);
    cached.lastError = {
      code: classified.code,
      message: classified.safeMessage,
      at: new Date().toISOString(),
    };

    // Single retry after resetting a stale cross-request socket in Cloudflare Workers.
    if (classified.code === "CROSS_REQUEST_IO") {
      try {
        await mongoose.disconnect().catch(() => {});
        cached.conn = await openConnection(mongoUri);
        cached.lastConnectedAt = new Date().toISOString();
        cached.lastError = null;
        return cached.conn;
      } catch (retryError) {
        const retryClassified = classifyMongoError(retryError);
        cached.lastError = {
          code: retryClassified.code,
          message: retryClassified.safeMessage,
          at: new Date().toISOString(),
        };
        throw retryError;
      }
    }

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
