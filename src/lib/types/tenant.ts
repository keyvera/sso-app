/**
 * Tenant-related type definitions
 */

export interface TenantInfo {
  id: string;
  name: string;
  domain: string;
  isActive: boolean;
}

export interface TenantContextType {
  tenant: TenantInfo | null;
  setTenant: (tenant: TenantInfo | null) => void;
  isLoading: boolean;
}
