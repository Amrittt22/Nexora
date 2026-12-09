export function authenticatedNotificationRequest(
  options: RequestInit,
  accessToken: string,
): RequestInit {
  return {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
    },
  }
}
