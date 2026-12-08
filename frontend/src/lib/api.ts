import type { ReadinessResponse } from "@/types/health";

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
}

export async function fetchReadiness(): Promise<ReadinessResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/health`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend health request failed with status ${response.status}`);
  }
  return (await response.json()) as ReadinessResponse;
}
