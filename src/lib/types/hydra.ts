/**
 * Type definitions for ORY Hydra OAuth2/OIDC flows
 * Provides type safety for all Hydra-related operations
 */

/**
 * OAuth2 Login Request from Hydra
 */
export interface OAuth2LoginRequest {
  challenge: string;
  client?: {
    client_id?: string;
    client_name?: string;
    client_uri?: string;
    logo_uri?: string;
    policy_uri?: string;
    tos_uri?: string;
    contacts?: string[];
    grant_types?: string[];
    response_types?: string[];
    redirect_uris?: string[];
    scope?: string;
    owner?: string;
    skip_consent?: boolean;
    skip_logout_consent?: boolean;
    token_endpoint_auth_method?: string;
    token_endpoint_auth_signing_alg?: string;
    jwks_uri?: string;
    jwks?: Record<string, unknown>;
    request_uris?: string[];
    request_object_signing_alg?: string;
    userinfo_signed_response_alg?: string;
    subject_type?: string;
    allowed_cors_origins?: string[];
    audience?: string[];
    backchannel_logout_uri?: string;
    backchannel_logout_session_required?: boolean;
    frontchannel_logout_uri?: string;
    frontchannel_logout_session_required?: boolean;
    post_logout_redirect_uris?: string[];
    metadata?: Record<string, unknown>;
  };
  oidc_context?: {
    acr_values?: string[];
    display?: string;
    id_token_hint_claims?: Record<string, unknown>;
    login_hint?: string;
    ui_locales?: string[];
  };
  request_url?: string;
  requested_access_token_audience?: string[];
  requested_scope?: string[];
  session_id?: string;
  skip?: boolean;
  subject?: string;
}

/**
 * OAuth2 Consent Request from Hydra
 */
export interface OAuth2ConsentRequest {
  challenge: string;
  client?: OAuth2LoginRequest["client"];
  oidc_context?: OAuth2LoginRequest["oidc_context"];
  request_url?: string;
  requested_access_token_audience?: string[];
  requested_scope?: string[];
  acr?: string;
  context?: Record<string, unknown>;
  login_challenge?: string;
  login_session_id?: string;
  skip?: boolean;
  subject?: string;
}

/**
 * Accept Login Request Body
 */
export interface AcceptOAuth2LoginRequest {
  subject: string;
  remember?: boolean;
  remember_for?: number;
  acr?: string;
  amr?: string[];
  context?: Record<string, unknown>;
  force_subject_identifier?: string;
}

/**
 * Accept Login Response
 */
export interface AcceptOAuth2LoginResponse {
  redirect_to: string;
}

/**
 * Reject Login Request Body
 */
export interface RejectOAuth2Request {
  error?: string;
  error_debug?: string;
  error_description?: string;
  error_hint?: string;
  status_code?: number;
}

/**
 * Reject Request Response
 */
export interface RejectOAuth2RequestResponse {
  redirect_to: string;
}

/**
 * Accept Consent Request Body
 */
export interface AcceptOAuth2ConsentRequest {
  grant_scope?: string[];
  grant_access_token_audience?: string[];
  remember?: boolean;
  remember_for?: number;
  session?: {
    access_token?: Record<string, unknown>;
    id_token?: Record<string, unknown>;
  };
  handled_at?: string;
}

/**
 * Accept Consent Response
 */
export interface AcceptOAuth2ConsentResponse {
  redirect_to: string;
}

/**
 * Hydra Error Response
 */
export interface HydraErrorResponse {
  error?: string;
  error_debug?: string;
  error_description?: string;
  error_hint?: string;
  status_code?: number;
}
