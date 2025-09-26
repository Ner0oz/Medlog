// services/profile.js
import { api } from "./api";

/** GET /profile (يتطلب Authorization) */
export async function getProfile() {
  const { data } = await api.get("/profile");
  return data; // { userId, firstName, lastName, dob, phone, updatedAt }
}
