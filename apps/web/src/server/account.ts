import "server-only";
import { accountUnitOfWork } from "@piochio/adapters";
import { TERMS_VERSION } from "@piochio/contracts";
import { deleteAccount, recordConsent } from "@piochio/core";
import { server } from "./context";

export function account() {
  const { db, files, clock } = server();
  const uow = accountUnitOfWork(db);
  return {
    consent: recordConsent({ uow, clock, termsVersion: TERMS_VERSION }),
    delete: deleteAccount({ uow, files }),
  };
}
