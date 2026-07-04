import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "../lib/supabase";

export const useSellerStore = create(
  persist(
    (set) => ({
      sellerId: "",
      apiKey: "",
      config: null,
      setSeller: (sellerId, apiKey, config) =>
        set({ sellerId, apiKey, config }),
      logout: () => set({ sellerId: "", apiKey: "", config: null }),
    }),
    { name: "orderflow-seller" },
  ),
);

export const useAdminStore = create(
  persist(
    (set) => ({
      token: "",
      setToken: (token) => set({ token }),
      logout: async () => {
        await supabase.auth.signOut();
        set({ token: "" });
      },
    }),
    { name: "orderflow-admin" },
  ),
);

// Restore Supabase session on page reload from persisted token
export async function restoreAdminSession(token) {
  if (!token) return false;
  const { data } = await supabase.auth.getSession();
  return !!data?.session;
}
