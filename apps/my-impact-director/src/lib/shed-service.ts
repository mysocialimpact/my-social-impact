import { AppError } from "./security";

export const shedMerchant = "acct_1TmpEHFnN1aHQF6I";
export function shedConnected() {
  return (
    process.env.VERCEL_ENV === "production" &&
    (process.env.MID_SHED_SERVICE_KEY?.length || 0) >= 40
  );
}
export async function shed<T>(
  action: string,
  fields: Record<string, string> = {},
): Promise<T> {
  if (!shedConnected())
    throw new AppError(503, "Meeting booking is currently unavailable.");
  const response = await fetch(
    "https://www.theideasshed.com/api/impact-director",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + process.env.MID_SHED_SERVICE_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ...fields, action }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    },
  );
  if (!response.ok)
    throw new AppError(
      response.status === 409 ? 409 : 503,
      response.status === 409
        ? "That appointment has just been taken. Choose another time."
        : "The shared booking and payment service is temporarily unavailable.",
    );
  return response.json();
}
