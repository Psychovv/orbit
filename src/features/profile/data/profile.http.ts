import type { Profile, ProfileRepository } from "./profile.repository";
import { fetchJson, jsonBody } from "@/shared/lib/http";

export function createHttpProfileRepository(): ProfileRepository {
  return {
    async get() {
      return fetchJson<Profile>("/api/profile", undefined, "Falha ao carregar o perfil");
    },
    async update(data) {
      return fetchJson<Profile>("/api/profile", jsonBody("PUT", data), "Falha ao salvar o perfil");
    },
  };
}
