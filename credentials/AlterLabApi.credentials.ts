import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from "n8n-workflow";
import { keysUrl, signupUrl } from "../nodes/AlterLab/links";
import { SOURCE_HEADER, SOURCE_VALUE } from "../nodes/AlterLab/params";

export class AlterLabApi implements ICredentialType {
  name = "alterLabApi";
  displayName = "AlterLab API";
  icon = {
    light: "file:../nodes/AlterLab/alterlab.svg",
    dark: "file:../nodes/AlterLab/alterlab.dark.svg",
  } as const;
  documentationUrl =
    "https://docs.alterlab.io/api?utm_source=n8n&utm_medium=integration&utm_campaign=community_node";

  properties: INodeProperties[] = [
    {
      displayName: `New to AlterLab? <a href="${signupUrl("credential_api_key")}" target="_blank">Sign up free</a> ($1 balance, no card) to get an API key.`,
      name: "signupNotice",
      type: "notice",
      default: "",
    },
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      required: true,
      description: `New to AlterLab? <a href="${signupUrl("credential_api_key")}" target="_blank">Sign up free</a> ($1 balance, no card), then copy a key from <a href="${keysUrl("credential_api_key")}" target="_blank">API Keys</a>. Or skip the key and use the Sign in with AlterLab (OAuth2) credential.`,
    },
    {
      displayName: "Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://api.alterlab.io",
      description:
        "AlterLab API base URL. Only change for self-hosted instances.",
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        "X-API-Key": "={{$credentials.apiKey}}",
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      // Keep exactly one trailing slash so n8n resolves the relative URL as a
      // path reference instead of replacing a self-hosted path prefix.
      baseURL:
        "={{($credentials.baseUrl || 'https://api.alterlab.io').replace(/\\/+$/, '') + '/'}}",
      // GET /api/v1/auth/identity verifies the X-API-Key without spending
      // credits or touching usage/rate-limit state. (/api/v1/usage is
      // JWT-only and always 401s for API keys — #326.)
      url:
        "={{($credentials.baseUrl || 'https://api.alterlab.io').replace(/\\/+$/, '').endsWith('/api/v1') ? 'auth/identity' : 'api/v1/auth/identity'}}",
      method: "GET",
      headers: { [SOURCE_HEADER]: SOURCE_VALUE },
    },
  };
}
