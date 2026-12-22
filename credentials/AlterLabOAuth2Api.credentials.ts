import type {
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from "n8n-workflow";
import { SOURCE_HEADER, SOURCE_VALUE } from "../nodes/AlterLab/params";

/**
 * AlterLab OAuth2 (Authorization Code + PKCE, public client).
 *
 * The credential extends n8n's built-in `oAuth2Api`, so every override below
 * MUST use the inherited property names (`authUrl`, `accessTokenUrl`,
 * `clientId`, ...). An override under any other name leaves the inherited
 * field visible and blank (ALT-80 / #46).
 *
 * No secret is shipped in this package. Self-hosted n8n callback URLs differ
 * per instance, so the default path uses OAuth 2.0 Dynamic Client Registration
 * (RFC 7591): n8n reads AlterLab's discovery document, registers a public
 * client for this instance's own callback URL and runs PKCE (S256). Users who
 * cannot use dynamic registration switch it off and paste a client ID obtained
 * from `POST /api/v1/oauth/register` (see README).
 *
 * `dynamicClientRegistration = true` makes n8n 2.49+ register and authorize
 * with the `scope` default below. Without it, and on older n8n regardless, n8n
 * requests every scope in the server's `scopes_supported`.
 */

export const ALTERLAB_API_URL = "https://api.alterlab.io";
/** Browser-facing authorization route (a GET; the API route of the same name is POST-only on older deployments). */
export const ALTERLAB_AUTHORIZE_URL = "https://alterlab.io/oauth/authorize";
export const ALTERLAB_TOKEN_URL = `${ALTERLAB_API_URL}/api/v1/oauth/token`;
/** Scope vocabulary of the AlterLab authorization server (`scopes_supported`). */
export const ALTERLAB_OAUTH_SCOPES = [
  "scrape",
  "account:read",
  "billing:read",
  "sessions",
  "hands:read",
  "hands:write",
  "hands:control",
  "api_key:issue",
];
/**
 * The minimum the shipped operations need; AlterLab refuses an OAuth token on
 * any route whose scope it lacks. `scrape`: scrape, jobs, estimate, crawl,
 * search, map, extract and batch. `account:read`: the credential test.
 * `billing:read`: Account > Get Balance. `sessions`: the Session operations.
 */
export const ALTERLAB_DEFAULT_SCOPE = "scrape account:read billing:read sessions";

export class AlterLabOAuth2Api implements ICredentialType {
  name = "alterLabOAuth2Api";
  displayName = "AlterLab OAuth2 API";
  icon = {
    light: "file:../nodes/AlterLab/alterlab.svg",
    dark: "file:../nodes/AlterLab/alterlab.dark.svg",
  } as const;
  documentationUrl =
    "https://docs.alterlab.io/api?utm_source=n8n&utm_medium=integration&utm_campaign=community_node";

  extends = ["oAuth2Api"];

  dynamicClientRegistration = true;

  properties: INodeProperties[] = [
    {
      displayName:
        "New to AlterLab? Click Connect: you can create a free account in the same window. Needs n8n 2.10+ served over HTTPS, or on http://localhost for a local n8n; otherwise use the API Key credential.",
      name: "signupNotice",
      type: "notice",
      default: "",
    },
    {
      displayName: "Register Client Automatically",
      name: "useDynamicClientRegistration",
      type: "boolean",
      default: true,
      description:
        "Whether n8n registers itself with AlterLab for this instance's callback URL (OAuth Dynamic Client Registration). Turn off only to use a client ID you registered yourself, see the package README. On n8n 2.49+ use the setup mode choice at the top of this window instead.",
    },
    {
      displayName: "Server URL",
      name: "serverUrl",
      type: "hidden",
      default: ALTERLAB_API_URL,
    },
    {
      displayName: "Grant Type",
      name: "grantType",
      type: "hidden",
      default: "pkce",
    },
    {
      displayName: "Authorization URL",
      name: "authUrl",
      type: "hidden",
      default: ALTERLAB_AUTHORIZE_URL,
    },
    {
      displayName: "Access Token URL",
      name: "accessTokenUrl",
      type: "hidden",
      default: ALTERLAB_TOKEN_URL,
    },
    {
      displayName: "Client ID",
      name: "clientId",
      type: "string",
      default: "",
      required: true,
      displayOptions: {
        show: { useDynamicClientRegistration: [false] },
      },
      description:
        "The client_id returned by POST /api/v1/oauth/register for this n8n instance's callback URL",
    },
    {
      displayName: "Client Secret",
      name: "clientSecret",
      type: "string",
      typeOptions: { password: true },
      default: "",
      displayOptions: {
        show: { useDynamicClientRegistration: [false] },
      },
      description:
        "Leave empty. AlterLab clients registered with token_endpoint_auth_method=none are public and use PKCE instead of a secret",
    },
    {
      displayName: "Scope",
      name: "scope",
      type: "hidden",
      default: ALTERLAB_DEFAULT_SCOPE,
    },
    {
      displayName: "Auth URI Query Parameters",
      name: "authQueryParameters",
      type: "hidden",
      default: "",
    },
    {
      // Public client: no client secret is sent, so credentials in the
      // Authorization header (the n8n default) are never produced.
      displayName: "Authentication",
      name: "authentication",
      type: "hidden",
      default: "header",
    },
  ];

  // GET /api/v1/auth/identity accepts X-API-Key, Bearer sk_ and Bearer alo_at_
  // (OAuth) credentials and spends no credits. OAuth tokens need `account:read`.
  test: ICredentialTestRequest = {
    request: {
      baseURL: ALTERLAB_API_URL,
      url: "/api/v1/auth/identity",
      method: "GET",
      headers: { [SOURCE_HEADER]: SOURCE_VALUE },
    },
  };
}
