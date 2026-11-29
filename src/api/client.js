const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}

function serviceName(path) {
  const route = path.split("?")[0];
  if (route.includes("/student/scholarship") || route.includes("/scholarship")) return "Scholarship";
  if (route.includes("/student/auth")) return "Student sign-in";
  if (route.includes("/hod/students")) return "Student roster";
  if (route.includes("/staff/students")) return "Student directory";
  if (route.includes("/student")) return "Student portal";
  if (route.includes("/grievance")) return "Grievance";
  if (route.includes("/department")) return "Department";
  if (route.includes("/hostel")) return "Hostel";
  if (route.includes("/training-placement")) return "Training and placement";
  if (route.includes("/leadership")) return "Leadership profiles";
  if (route.includes("/notice")) return "Notice";
  if (route.includes("/site-content")) return "Site content";
  if (route.includes("/public-contact")) return "Principal contact";
  if (route.includes("/media")) return "Media";
  if (route.includes("/auth")) return "Staff sign-in";
  if (route.includes("/students")) return "Student records";
  if (route.includes("/audit")) return "Audit log";
  return "Portal";
}

function reportServiceError(path, error) {
  if (typeof window === "undefined" || (error.status && error.status < 500)) return;
  const currentPage = window.location.hash.replace(/^#/, "") || "/";
  if (currentPage === "/") return;
  window.dispatchEvent(new CustomEvent("api-service-error", {
    detail: {
      service: serviceName(path),
      technicalDetails: error.technicalDetails || error.message,
    },
  }));
}

async function readErrorMessage(response, fallback) {
  const responseText = await response.text();
  let errorBody;
  try {
    errorBody = JSON.parse(responseText);
  } catch {
    errorBody = null;
  }
  const detail = errorBody?.detail || errorBody?.message;
  const isConnectionError = /ECONNREFUSED|localhost:8080|127\.0\.0\.1:8080/i.test(
    `${typeof detail === "string" ? detail : ""} ${responseText}`,
  );
  if (isConnectionError) {
    return {
      message: "We couldn't connect to this service. Please try again shortly.",
      technicalDetails: typeof detail === "string" && detail.trim() ? detail : responseText,
    };
  }
  if (typeof detail === "string" && detail.trim()) {
    return { message: detail, technicalDetails: responseText };
  }

  const statusMessages = {
    400: "Some submitted information is invalid. Check the highlighted fields and try again.",
    401: "Your session is missing or expired. Sign in again and retry.",
    403: "Your account does not have permission to perform this action.",
    404: "The requested record or service was not found.",
    409: "This action conflicts with existing data. Check for duplicate or incompatible records.",
    413: "The uploaded file is larger than this service allows.",
    429: "Too many requests were made. Wait briefly, then try again.",
    503: "This service is temporarily unavailable. Please try again shortly.",
  };
  return {
    message: statusMessages[response.status] || fallback,
    technicalDetails: responseText,
  };
}

export async function apiRequest(path, { token, method = "GET", body, signal } = {}) {
  const headers = new Headers();
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal,
      cache: "no-store",
    });
  } catch (cause) {
    if (cause.name === "AbortError") throw cause;
    const error = new Error(
      "We couldn't connect to this service. Check your connection and try again shortly.",
      { cause },
    );
    error.technicalDetails = cause.message || String(cause);
    reportServiceError(path, error);
    throw error;
  }

  if (response.status === 204) return null;
  if (!response.ok) {
    const result = await readErrorMessage(
      response,
      `${serviceName(path)} service returned an unexpected error (HTTP ${response.status}).`,
    );
    const error = new Error(result.message);
    error.technicalDetails = result.technicalDetails;
    error.status = response.status;
    reportServiceError(path, error);
    throw error;
  }
  return response.json();
}

async function fetchFileBlob(path, token, fallback) {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response;
  try {
    response = await fetch(apiUrl(path), {
      headers,
      cache: "no-store",
    });
  } catch (cause) {
    const error = new Error(
      "We couldn't connect to this service. Check your connection and try again shortly.",
      { cause },
    );
    error.technicalDetails = cause.message || String(cause);
    reportServiceError(path, error);
    throw error;
  }
  if (!response.ok) {
    const result = await readErrorMessage(
      response,
      fallback || `${serviceName(path)} download failed (HTTP ${response.status}).`,
    );
    const error = new Error(result.message);
    error.technicalDetails = result.technicalDetails;
    error.status = response.status;
    reportServiceError(path, error);
    throw error;
  }
  return response.blob();
}

export async function downloadFile(path, { token, filename } = {}) {
  const blob = await fetchFileBlob(path, token);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function viewPdfFile(path, { token } = {}) {
  const viewer = window.open("about:blank", "_blank");
  if (!viewer) throw new Error("Allow pop-ups to view this PDF.");

  try {
    const blob = await fetchFileBlob(path, token, "The uploaded PDF could not be opened.");
    const pdf = blob.type === "application/pdf" ? blob : new Blob([blob], { type: "application/pdf" });
    const url = URL.createObjectURL(pdf);
    viewer.opener = null;
    viewer.location.replace(url);
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
  } catch (error) {
    viewer.close();
    throw error;
  }
}
