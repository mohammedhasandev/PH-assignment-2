import "dotenv/config";

const required = ["DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN"] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const env = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN as string,
  nodeEnv: process.env.NODE_ENV ?? "development",
};

export default env;
