import { parseEnv, workerEnvSchema } from "@piochio/contracts";

export const readEnv = () =>
  parseEnv(workerEnvSchema, process.env, process.env.NODE_ENV === "production");
