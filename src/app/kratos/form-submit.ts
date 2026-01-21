/**
 * Get the form action URL from Kratos flow
 */
export function getFormAction(flow: { ui: { action: string } }): string {
  return flow.ui.action;
}

/**
 * Submit form data to Kratos using FormData (for browser flows)
 * This follows Kratos browser flow requirements for form-based submissions
 */
export async function submitKratosForm(
  actionUrl: string,
  formData: Record<string, string | Blob>,
  options: {
    withCredentials?: boolean;
  } = {}
): Promise<Response> {
  const form = new FormData();
  
  // Add all form fields
  for (const [key, value] of Object.entries(formData)) {
    if (value !== null && value !== undefined) {
      form.append(key, value);
    }
  }
  
  // Submit as multipart/form-data
  const response = await fetch(actionUrl, {
    method: "POST",
    body: form,
    credentials: options.withCredentials ? "include" : "same-origin",
    headers: {
      // Don't set Content-Type - browser will set it with boundary
    },
  });
  
  return response;
}

/**
 * Submit form data as URL-encoded (alternative format)
 * Handles redirects manually to avoid CORS issues
 */
export async function submitKratosFormUrlEncoded(
  actionUrl: string,
  formData: Record<string, string>,
  options: {
    withCredentials?: boolean;
  } = {}
): Promise<Response> {
  const params = new URLSearchParams();
  
  // Add all form fields
  for (const [key, value] of Object.entries(formData)) {
    if (value !== null && value !== undefined) {
      params.append(key, value);
    }
  }
  
  const response = await fetch(actionUrl, {
    method: "POST",
    body: params,
    credentials: options.withCredentials ? "include" : "same-origin",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    redirect: "manual", // Don't follow redirects automatically - handle them manually
  });
  
  // If response is a redirect, handle it manually
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("Location");
    if (location) {
      // If redirect is to our own origin, fetch the redirected URL
      try {
        const redirectUrl = new URL(location, window.location.origin);
        if (redirectUrl.origin === window.location.origin) {
          // Same origin redirect - fetch the new URL
          const redirectResponse = await fetch(location, {
            method: "GET",
            credentials: options.withCredentials ? "include" : "same-origin",
          });
          return redirectResponse;
        } else {
          // Cross-origin redirect - return the redirect response
          // The caller should handle this
          return response;
        }
      } catch {
        // Invalid URL - return original response
        return response;
      }
    }
  }
  
  return response;
}

/**
 * Parse Kratos flow response from fetch Response
 * Handles redirects and JSON responses
 */
export async function parseKratosFlowResponse<T>(
  response: Response
): Promise<{ data: T | null; error?: { status: number; data: { redirect?: string; flow?: string; [key: string]: unknown } } }> {
  // Handle redirect responses (302, 303, etc.)
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("Location");
    if (location) {
      // Try to extract flow ID from redirect URL
      const url = new URL(location, window.location.origin);
      const flowId = url.searchParams.get("flow");
      
      if (flowId && url.origin === window.location.origin) {
        // Same origin redirect with flow ID - fetch the flow
        try {
          // The redirect URL should point to our settings page with flow parameter
          // We need to fetch the flow using the Kratos API instead
          // For now, return an error indicating we need to handle the redirect
          return {
            data: null,
            error: {
              status: response.status,
              data: {
                redirect: location,
                flow: flowId,
              },
            },
          };
        } catch (e) {
          // Fall through to error handling
        }
      }
    }
    
    return {
      data: null,
      error: {
        status: response.status,
        data: {
          redirect: response.headers.get("Location") || "",
        },
      },
    };
  }
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    return {
      data: null,
      error: {
        status: response.status,
        data: errorData,
      },
    };
  }
  
  const data = await response.json();
  return { data: data as T, error: undefined };
}
