import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@/types";
import { clearTokens, setTokens } from "@/api/client";

interface AuthState {
  user: AuthUser | null;
  setAuth: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  setUser: (user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setAuth: (user, accessToken, refreshToken) => {
        setTokens(accessToken, refreshToken);
        set({ user });
      },
      setUser: (user) => set({ user }),
      logout: () => {
        clearTokens();
        set({ user: null });
        // End the Firebase browser session too, so account switching is explicit.
        void import("firebase/auth").then(({ getAuth, signOut }) => {
          if (getAuth().app) return signOut(getAuth());
        }).catch(() => undefined);
      },
    }),
    {
      name: "taskflex.auth",
      partialize: (state) => ({ user: state.user }),
    }
  )
);
