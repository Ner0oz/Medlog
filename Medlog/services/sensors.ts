/**
 * Automatic measurements. No tracker is connected yet, so these return made-up numbers for testing.
 * To add a device, replace the two measure functions and set SIMULATED to false. The screens stay the same.
 */
export const SIMULATED = true;

/** Made-up numbers are only saved while developing. In a published app they must never reach a health record. */
export const CAN_SAVE_SENSOR_READINGS = !SIMULATED || __DEV__;

const between = (low: number, high: number) => Math.floor(Math.random() * (high - low + 1)) + low;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function measureBloodPressure() {
  await wait(3000);
  return { systolic: between(110, 150), diastolic: between(70, 95), pulse: between(65, 90) };
}

export async function measureGlucose() {
  await wait(3000);
  return between(80, 160);
}
