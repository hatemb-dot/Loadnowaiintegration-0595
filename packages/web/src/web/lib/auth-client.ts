import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: `${window.location.origin}/api/auth`,
});

export type Session = typeof authClient.$Infer.Session;
