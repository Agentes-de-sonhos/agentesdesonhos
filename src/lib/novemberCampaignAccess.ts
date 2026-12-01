import { agencyContextHost } from "@/lib/agencyContextLink";
import { isCompletePresentationHost } from "@/lib/adsBriefingPreview";

import { isMundoNovemberCampaignHost, MUNDO_NOVEMBER_CAMPAIGN_PATH, MUNDO_NOVEMBER_CAMPAIGN_PUBLIC } from "@/lib/mundoNovemberCampaign";

export const NOVEMBER_CAMPAIGN_PATH = MUNDO_NOVEMBER_CAMPAIGN_PATH;
export function isNovemberCampaignArchived(hostname: string): boolean {
  return isMundoNovemberCampaignHost(hostname) && !MUNDO_NOVEMBER_CAMPAIGN_PUBLIC;
}
export function isNovemberCampaignAllowed(hostname: string, search: string): boolean {
  const host = hostname.toLowerCase();
  // Functional campaign only on the agency domains or an explicit technical tenant context.
  if (isMundoNovemberCampaignHost(host)) return MUNDO_NOVEMBER_CAMPAIGN_PUBLIC;
  if (!isCompletePresentationHost(host)) return false;
  return isMundoNovemberCampaignHost(agencyContextHost(host, search) ?? "");
}
