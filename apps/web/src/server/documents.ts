import "server-only";
import { documentsUnitOfWork } from "@piochio/adapters";
import { documents as documentCases } from "@piochio/core";
import { server } from "./context";

export function documents() {
  const { db, clock } = server();
  return documentCases({ uow: documentsUnitOfWork(db), clock });
}
