import "server-only";
import { hitRateLimit } from "@piochio/adapters";
import pino from "pino";
import { server } from "./context";
import { createRoute } from "./define-route";
import { actorFromHeaders } from "./session";

const logger = pino({ base: undefined });

export const defineRoute = createRoute(() => {
  const { env, db, clock } = server();
  return {
    appOrigin: env.APP_ORIGIN,
    actorOf: actorFromHeaders,
    hit: (key, max, windowSeconds) =>
      hitRateLimit(db, { key, max, windowSeconds, now: clock.now() }),
    log: (entry) => logger.info(entry),
  };
});
