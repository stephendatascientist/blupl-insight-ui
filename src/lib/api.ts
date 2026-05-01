export interface ApiError {
  error: string;
  message: string;
}

export interface PivotRecord {
  asset_name: string;
  ip_address: string | null;
  in_dis: boolean;
  in_bp: boolean;
  in_cmdb: boolean;
  dis_owner: string | null;
  bp_management_domain: string | null;
  dis_hostname: string | null;
  dis_ip: string | null;
  dis_status: string | null;
  bp_impl_status: string | null;
  [key: string]: string | number | boolean | null | undefined;
}

export interface ExtractResponse<T = Record<string, string | number | boolean | null | undefined>> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface GroupedCount {
  group: string;
  count: number;
}

export async function apiCall<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Don't set Content-Type for FormData (browser sets multipart boundary)
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    if (res.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }
      throw new Error("Unauthorized");
    }

    let error: ApiError;
    try {
      error = await res.json();
    } catch {
      throw new Error(`Request failed with status ${res.status}`);
    }
    throw new Error(error.message || error.error || "Request failed");
  }

  return res.json();
}

export const reportsApi = {
  getPivotData: () => apiCall<PivotRecord[]>("/api/v1/report/pivot"),
  getExtractData: <T = Record<string, string | number | boolean | null | undefined>>(
    type: "blue-planet" | "cmdb" | "dis",
    params: Record<string, string | number | boolean | undefined | null> = {}
  ) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((v) => query.append(key, v));
      } else if (value !== undefined && value !== null) {
        query.append(key, value.toString());
      }
    });
    return apiCall<ExtractResponse<T> | GroupedCount[]>(
      `/api/v1/extract/${type}?${query.toString()}`
    );
  },
};
