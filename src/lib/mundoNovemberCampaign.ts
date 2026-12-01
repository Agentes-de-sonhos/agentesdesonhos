// Temporary public campaign switch. The offers data and private preview remain intact.
export const MUNDO_NOVEMBER_CAMPAIGN_PUBLIC = false;
export const MUNDO_NOVEMBER_CAMPAIGN_PATH = "/oportunidades-novembro";

export function isMundoNovemberCampaignHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return host === "omundoemcores.com.br" || host === "www.omundoemcores.com.br";
}
