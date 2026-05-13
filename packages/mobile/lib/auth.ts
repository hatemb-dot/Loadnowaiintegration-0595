import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";

const apiUrl =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  "http://localhost:4200";

// Strip trailing slash
const baseURL = apiUrl.replace(/\/$/, "");

export const authClient = createAuthClient({
  baseURL: `${baseURL}/api/auth`,
  fetchOptions: {
    headers: {
      Origin: baseURL,
    },
  },
  storage: {
    getItem: (key: string) => SecureStore.getItemAsync(key),
    setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
    removeItem: (key: string) => SecureStore.deleteItemAsync(key),
  },
});

export type Session = typeof authClient.$Infer.Session;
