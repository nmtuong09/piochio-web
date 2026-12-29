export type Actor =
  | { kind: "guest" }
  | { kind: "teacher"; userId: string }
  | { kind: "member"; email: string; name: string; isAdmin?: boolean };
