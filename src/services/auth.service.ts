import type { User } from "@/types";
import { apiClient } from "./api-client";

export const authService = {
  login(email: string, password: string): Promise<User> {
    return apiClient<User>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  },
  register(data: { email: string; password: string; firstName: string; lastName: string }): Promise<User> {
    return apiClient<User>("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
  },
  async getProfile(): Promise<User | null> {
    try { return await apiClient<User>("/api/auth/profile"); } catch { return null; }
  },
  async logout(): Promise<void> {
    await apiClient("/api/auth/logout", { method: "POST" });
  },
};
