import { parseEnv, publicEnvSchema, webEnvSchema } from "@piochio/contracts";

export const isProduction = process.env.NODE_ENV === "production";

export const readEnv = (production = isProduction) =>
  parseEnv(webEnvSchema, process.env, production);

/** Phần được ghi vào trang lúc build. Không chứa khóa bí mật. */
export const readPublicEnv = () => parseEnv(publicEnvSchema, process.env, false);
