import { useAgencyStartupContent } from "@/components/public/PublicAgencyStartup";
import { useEffect, useState, lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Quote, ServiceType, ServiceData } from "@/types/quote";
import type { AgentProfile } from "@/hooks/useAgentProfile";
import { AgencyBrandLoader, useBrandLoaderHold } from "@/components/public/AgencyBrandLoader";
import { usePublicLoaderBrand } from "@/hooks/usePublicLoaderBrand";

const OrcamentoPublico = lazy(() => import("@/pages/OrcamentoPublico"));

async function fetchQuoteByPublicCode(agencySlug: string, code: string) {
  const { data, error } = await supabase.rpc('get_quote_by_public_code' as any, {
    p_agency_slug: agencySlug,
    p_code: code,
  });
  if (error) throw error;
  const result = data as any;
  if (result.error) throw new Error(result.error);
  return {
    quote: {
      ...result.quote,
      services: (result.services || []).map((s: any) => ({
        ...s,
        service_type: s.service_type as ServiceType,
        service_data: s.service_data as unknown as ServiceData,
      })),
      sections: result.sections || [],
      choice_groups: result.choice_groups || [],
      entry_extras: result.entry_extras || [],
    } as Quote,
    agentProfile: result.agent_profile as AgentProfile | null,
  };
}

export default function OrcamentoPublicoV2({
  agencySlugOverride,
  accessCodeOverride,
}: { agencySlugOverride?: string; accessCodeOverride?: string } = {}) {
  const params = useParams<{ agencySlug: string; accessCode: string }>();
  const agencySlug = agencySlugOverride ?? params.agencySlug;
  const accessCode = accessCodeOverride ?? params.accessCode;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [agentProfile, setAgentProfile] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loaderBrand = usePublicLoaderBrand(agencySlug);

  useEffect(() => {
    if (!agencySlug || !accessCode) {
      setError("Link inválido");
      setLoading(false);
      return;
    }

    fetchQuoteByPublicCode(agencySlug, accessCode)
      .then(({ quote, agentProfile }) => {
        setQuote(quote);
        setAgentProfile(agentProfile);
      })
      .catch((err) => {
        setError(err.message || "Orçamento não encontrado");
      })
      .finally(() => setLoading(false));
  }, [agencySlug, accessCode]);

  const loaderLogo = (agentProfile as any)?.agency_logo_url || loaderBrand.logoUrl;
  useAgencyStartupContent(!loading && (!!error || !quote), loaderLogo);
  const showBrandLoader = useBrandLoaderHold(loading, loaderLogo);

  if (showBrandLoader) {
    return (
      <AgencyBrandLoader
        logoUrl={loaderLogo}
        agencyName={(agentProfile as any)?.agency_name || loaderBrand.agencyName}
        cacheKey={agencySlug && accessCode ? `c:${agencySlug}/${accessCode}` : null}
      />
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/20 to-primary/5 p-4">
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-destructive">{error || "Orçamento não encontrado"}</p>
          <p className="text-sm text-muted-foreground">Verifique o link e tente novamente.</p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<AgencyBrandLoader logoUrl={loaderLogo} agencyName={loaderBrand.agencyName} cacheKey={agencySlug && accessCode ? `c:${agencySlug}/${accessCode}` : null} />}>
      <OrcamentoPublico
        quoteOverride={quote}
        agentProfileOverride={agentProfile}
        agencySlugOverride={agencySlug}
        accessCodeOverride={accessCode}
      />
    </Suspense>
  );
}
