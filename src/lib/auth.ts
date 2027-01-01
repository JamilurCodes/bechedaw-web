import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient } from "mongodb";

const globalForAuth = globalThis as unknown as {
  __bechedawMongoClient?: MongoClient;
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const isProduction = process.env.VERCEL_ENV === "production" || process.env.DEPLOYMENT_ENV === "production";
const configuredBaseURL = process.env.BETTER_AUTH_URL?.trim();
if (isProduction && !configuredBaseURL) {
  throw new Error("BETTER_AUTH_URL is required in production.");
}
const baseURL = (configuredBaseURL || "http://localhost:3000").replace(/\/+$/, "");
if (isProduction) {
  let parsedBaseURL: URL;
  try {
    parsedBaseURL = new URL(baseURL);
  } catch {
    throw new Error("BETTER_AUTH_URL must be a valid absolute URL.");
  }
  if (
    parsedBaseURL.protocol !== "https:" ||
    parsedBaseURL.pathname !== "/" ||
    parsedBaseURL.search ||
    parsedBaseURL.hash ||
    ["localhost", "127.0.0.1", "::1"].includes(parsedBaseURL.hostname)
  ) {
    throw new Error("BETTER_AUTH_URL must use a public HTTPS origin in production.");
  }
}

const jwtAudience = isProduction ? requiredEnv("JWT_AUDIENCE") : process.env.JWT_AUDIENCE || "bechedaw-api";
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const googleConfigured = Boolean(googleClientId && googleClientSecret);

if (Boolean(googleClientId) !== Boolean(googleClientSecret)) {
  console.warn("[auth] Google OAuth disabled: both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required.");
}

function mongoHostnames(uri: string): string[] | null {
  const match = /^mongodb(?:\+srv)?:\/\/([^/?#]+)/.exec(uri.trim());
  if (!match) return null;
  let authority = match[1];
  const atIndex = authority.lastIndexOf("@");
  if (atIndex >= 0) authority = authority.slice(atIndex + 1);
  const hosts = authority.split(",").map((host) => host.trim()).filter(Boolean);
  if (!hosts.length) return null;
  const hostnames: string[] = [];
  for (const host of hosts) {
    if (/\s/.test(host)) return null;
    let hostname = host;
    if (hostname.startsWith("[")) {
      const end = hostname.indexOf("]");
      if (end < 0) return null;
      hostname = hostname.slice(1, end);
    } else {
      const colon = hostname.indexOf(":");
      if (colon >= 0) hostname = hostname.slice(0, colon);
    }
    if (!hostname) return null;
    hostnames.push(hostname.toLowerCase());
  }
  return hostnames;
}

const mongoUri = requiredEnv("MONGODB_URI");
if (isProduction) {
  const hostnames = mongoHostnames(mongoUri);
  if (!hostnames) {
    throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
  }
  if (hostnames.some((hostname) => ["localhost", "127.0.0.1", "::1"].includes(hostname))) {
    throw new Error("MONGODB_URI must target a non-local MongoDB deployment in production.");
  }
}

function getMongoClient(): MongoClient {
  if (!globalForAuth.__bechedawMongoClient) {
    globalForAuth.__bechedawMongoClient = new MongoClient(mongoUri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 10000,
    });
  }
  return globalForAuth.__bechedawMongoClient;
}

const databaseName = process.env.DB_NAME?.trim() || process.env.MONGODB_DB_NAME?.trim();
if (isProduction && !databaseName) {
  throw new Error("DB_NAME (or MONGODB_DB_NAME) is required in production.");
}
const authSecret = requiredEnv("BETTER_AUTH_SECRET");
if (isProduction && authSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters in production.");
}

const mongoClient = getMongoClient();
const db = mongoClient.db(databaseName || "bechedaw");

function assertPasswordPolicy(password: unknown) {
  if (typeof password !== "string") return;
  const strongEnough =
    password.length >= 6 && /[a-z]/.test(password) && /[A-Z]/.test(password);
  if (!strongEnough) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at least 6 characters and include both uppercase and lowercase letters.",
    });
  }
}

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL,
  secret: authSecret,
  trustedOrigins: [baseURL],
  database: mongodbAdapter(db, { client: mongoClient }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: googleClientId!,
          clientSecret: googleClientSecret!,
        },
      }
    : undefined,
  user: {
    modelName: "users",
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "user", input: false },
      sellerStatus: { type: "string", required: false, input: false },
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      businessName: { type: "string", required: false, input: false },
      businessDescription: { type: "string", required: false, input: false },
      isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
      signupIntent: { type: "string", required: false, input: true },
    },
  },
  session: { modelName: "sessions" },
  account: {
    modelName: "accounts",
    accountLinking: {
      enabled: true,
      // Keep Better Auth's default requireLocalEmailVerified gate (true) and
      // do not mark Google as a trusted provider: implicit linking therefore
      // requires both a verified Google email and a verified local email.
      // Different-email and profile-overwrite linking stay disabled.
      disableImplicitLinking: false,
      allowDifferentEmails: false,
      updateUserInfoOnLink: false,
    },
  },
  verification: { modelName: "verifications" },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 120,
    customRules: {
      "/sign-in/email": { window: 60, max: 12 },
      "/sign-up/email": { window: 60, max: 10 },
      "/token": { window: 60, max: 60 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          // Only the email/password sign-up endpoint may request the legacy
          // pending-seller account variant. OAuth profile or client data must
          // never elevate a new Google user beyond the default buyer role.
          const intent =
            context?.path === "/sign-up/email"
              ? (user as { signupIntent?: string }).signupIntent
              : undefined;
          if (intent === "sell") {
            // Seller sign-up starts as an unapproved seller — admin approval is still required.
            return {
              data: {
                ...user,
                role: "seller",
                sellerStatus: "pending",
                isBanned: false,
              },
            };
          }
          return {
            data: {
              ...user,
              role: "user",
              sellerStatus: null,
              isBanned: false,
            },
          };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = (ctx.body || {}) as { password?: string };
        assertPasswordPolicy(body.password);
      }
      if (ctx.path === "/sign-in/email") {
        const body = (ctx.body || {}) as { email?: string };
        if (body.email) {
          try {
            const found = await ctx.context.internalAdapter.findUserByEmail(
              body.email.trim().toLowerCase(),
            );
            if (found?.user && (found.user as { isBanned?: boolean }).isBanned) {
              throw new APIError("FORBIDDEN", {
                message: "Your account has been suspended. Please contact support.",
              });
            }
          } catch (error) {
            if (error instanceof APIError) throw error;
            // Lookup failures should not block normal sign-in; Express/proxy still enforce bans.
          }
        }
      }
    }),
  },
  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: jwtAudience,
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          email: user.email,
          name: user.name,
        }),
      },
      jwks: {
        keyPairConfig: { alg: "EdDSA" },
      },
    }),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
