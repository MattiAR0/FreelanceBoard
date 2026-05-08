let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`/api${input}`, { ...init, headers, credentials: "include" });

  if (res.status === 401 && accessToken) {
    const refreshRes = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });

    if (refreshRes.ok) {
      const data = await refreshRes.json();
      setAccessToken(data.accessToken);
      headers["Authorization"] = `Bearer ${data.accessToken}`;
      res = await fetch(`/api${input}`, { ...init, headers, credentials: "include" });
    } else {
      setAccessToken(null);
      window.location.href = "/login";
    }
  }

  return res;
}

export async function apiUpload(input: string, formData: FormData): Promise<Response> {
  const headers: Record<string, string> = {};

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let res = await fetch(`/api${input}`, {
    method: "POST",
    headers,
    body: formData,
    credentials: "include",
  });

  if (res.status === 401 && accessToken) {
    const refreshRes = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });

    if (refreshRes.ok) {
      const data = await refreshRes.json();
      setAccessToken(data.accessToken);
      headers["Authorization"] = `Bearer ${data.accessToken}`;
      res = await fetch(`/api${input}`, {
        method: "POST",
        headers,
        body: formData,
        credentials: "include",
      });
    } else {
      setAccessToken(null);
      window.location.href = "/login";
    }
  }

  return res;
}
