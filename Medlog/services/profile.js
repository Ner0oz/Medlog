// services/profile.js
import { api } from "./api";

/** GET /profile (يتطلب Authorization) */
export async function getProfile() {
  const { data } = await api.get("/profile");
  return data; // مثال: { firstName, lastName, dob, phone }
}

/** PUT /profile (يتطلب Authorization) */
export async function updateProfile({ firstName, lastName, dob, phone }) {
  // ملاحظة: dob يجب أن يكون ISO string مثل: "2000-05-12T00:00:00Z"
  const body = { firstName, lastName, dob, phone };
  const { data } = await api.put("/profile", body);
  return data;
}
