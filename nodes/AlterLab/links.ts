/**
 * Every link the package shows to a user. All point at alterlab.io and carry
 * the n8n campaign tags; `placement` says where the user saw the link.
 */
const tags = (placement: string) =>
  `utm_source=n8n&utm_medium=integration&utm_campaign=${placement}`;

/** Sign up, then land on the API keys page. */
export const signupUrl = (placement: string) =>
  `https://alterlab.io/signup?callbackUrl=%2Fdashboard%2Fkeys&${tags(placement)}`;

export const keysUrl = (placement: string) =>
  `https://alterlab.io/dashboard/keys?${tags(placement)}`;

export const billingUrl = (placement: string) =>
  `https://alterlab.io/dashboard/billing?${tags(placement)}`;

export const pricingUrl = (placement: string) =>
  `https://alterlab.io/pricing?${tags(placement)}`;
