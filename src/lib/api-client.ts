'use server';

export interface ValidateTenantDomainRequest {
  domain: string;
}

export interface TenantDto {
  id: string;
  name: string;
  description?: string;
  domain: string;
  isActive: boolean;
  createdAt: string;
}

export interface ValidateTenantDomainResponse {
  isValid: boolean;
  tenant: TenantDto | null;
  errorMessage?: string;
}

export async function validateTenantDomain(
  domain: string
): Promise<ValidateTenantDomainResponse> {
  const API_BASE_URL = process.env.TENANT_CORE_API_URL as string;
  try {
    const response = await fetch(`${API_BASE_URL}/tenants/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ domain } as ValidateTenantDomainRequest),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return {
        isValid: false,
        tenant: null,
        errorMessage: error.message || "Failed to validate tenant domain",
      };
    }

    const data = await response.json();
    return data as ValidateTenantDomainResponse;
  } catch (error) {
    return {
      isValid: false,
      tenant: null,
      errorMessage: "Network error. Please try again.",
    };
  }
}
