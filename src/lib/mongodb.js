import mongoose from "mongoose";

let cached = globalThis.__gadaaMongoose;

if (!cached) {
  cached = globalThis.__gadaaMongoose = {
    conn: null,
    promise: null,
    requestContext: null,
    srvWarned: false,
    lastConnectedAt: null,
    lastError: null,
  };
}

function getActiveWorkerRequestContext() {
  // Vinext stores per-request AsyncLocalStorage instances under these global symbols.
  // Check unifiedRequestContext first because App Router pages/routes run inside it.
  const unifiedStore =
    globalThis[Symbol.for("vinext.unifiedRequestContext.als")]?.getStore?.() ?? null;
  if (unifiedStore) {
    return unifiedStore.executionContext || unifiedStore;
  }
  const execCtx = globalThis[Symbol.for("vinext.requestContext.als")]?.getStore?.() ?? null;
  return execCtx;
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
    autoIndex: !isWorkers,
    autoCreate: !isWorkers,
    serverSelectionTimeoutMS: isWorkers ? 5000 : 8000,
    connectTimeoutMS: isWorkers ? 5000 : 10000,
    socketTimeoutMS: isWorkers ? 10000 : 20000,
    maxPoolSize: isWorkers ? 1 : 5,
    minPoolSize: 0,
    maxIdleTimeMS: isWorkers ? 1000 : 60000,
    heartbeatFrequencyMS: isWorkers ? 60000 : 10000,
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

  const isWorkers = isCloudflareWorkersRuntime();

  // On Cloudflare Workers, warn once per isolate if using mongodb+srv:// which can fail DNS SRV lookups.
  if (isWorkers && mongoUri.startsWith("mongodb+srv://") && !cached.srvWarned) {
    cached.srvWarned = true;
    console.warn(
      "MONGODB_URI uses mongodb+srv:// on Cloudflare Workers; if SRV lookups fail, switch to the standard mongodb:// connection string from MongoDB Atlas."
    );
  }

  const reqCtx = isWorkers ? getActiveWorkerRequestContext() : null;
  const isSameRequest = !isWorkers || (reqCtx !== null && cached.requestContext === reqCtx);

  // On Cloudflare Workers, sockets created in an earlier HTTP request hang or throw Error 1101
  // when reused in a later request. Recycle only when moving to a new request context so
  // multiple DB calls inside the same request share one clean connection.
  if (isWorkers && (cached.conn || cached.promise) && !isSameRequest) {
    try {
      await mongoose.disconnect();
    } catch {
      // Ignore disconnect errors from already-closed sockets
    }
    cached.conn = null;
    cached.promise = null;
    cached.requestContext = null;
  }

  if (isSameRequest && cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // Reset cached state if a previously established connection has dropped.
  // Avoid clearing while an initial connection promise is still in flight (cached.conn is null).
  if (cached.conn && mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
    cached.requestContext = null;
  }

  if (!cached.promise) {
    cached.requestContext = reqCtx;
    cached.promise = openConnection(mongoUri);
  }

  try {
    cached.conn = await cached.promise;
    cached.lastConnectedAt = new Date().toISOString();
    cached.lastError = null;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    cached.requestContext = null;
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
        cached.requestContext = reqCtx;
        cached.conn = await openConnection(mongoUri);
        cached.lastConnectedAt = new Date().toISOString();
        cached.lastError = null;
        return cached.conn;
      } catch (retryError) {
        cached.requestContext = null;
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
