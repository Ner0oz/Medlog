// services/schedules.js
import { api } from "./api";

export async function createQuickSchedule(payload) {
  // payload لازم يكون بصيغة:
  // { subjectId, timezone, medication:{name,dosage,instructions?}, rule:{times[],daysOfWeek[]}, period:{startDate,endDate} }
  const { data } = await api.post("/schedules/quick", payload);
  return data; // { scheduleId, scheduleItemId, medicationId, generatedDoses }
}