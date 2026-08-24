import type { User } from "@/types";
import { apiClient } from "./api-client";

export const authService = {
  async login(email: string, password: string): Promise<User> {
    try {
      return await apiClient<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    } catch {
      // Mock mode — replace with real API
      return {
        id: "mock-user-id",
        email,
        firstName: email.split("@")[0],
        lastName: "",
        createdAt: new Date().toISOString(),
      };
    }
  },

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<User> {
    try {
      return await apiClient<User>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      });
    } catch {
      return {
        id: "mock-user-id",
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        createdAt: new Date().toISOString(),
      };
    }
  },

  async getProfile(): Promise<User | null> {
    try {
      return await apiClient<User>("/api/auth/profile");
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient("/api/auth/logout", { method: "POST" });
    } catch {
      // Mock mode
    }
  },
};
