import "server-only";
import { hitRateLimit } from "@piochio/adapters";
import pino from "pino";
import { actorFromRole, DEV_ROLE_COOKIE } from "@/app/viewer";
import { server } from "./context";
import { createRoute } from "./define-route";

const logger = pino({ base: undefined });

export const defineRoute = createRoute(() => {
  const { env, db, clock } = server();
  return {
    appOrigin: env.APP_ORIGIN,
    actorOf: (cookies) => actorFromRole(cookies.get(DEV_ROLE_COOKIE)),
    hit: (key, max, windowSeconds) =>
      hitRateLimit(db, { key, max, windowSeconds, now: clock.now() }),
    log: (entry) => logger.info(entry),
  };
});
