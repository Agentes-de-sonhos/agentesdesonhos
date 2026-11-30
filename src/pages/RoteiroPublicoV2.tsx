import { AgencyBrandLoader } from "@/components/public/AgencyBrandLoader";
import { usePublicLoaderBrand } from "@/hooks/usePublicLoaderBrand";
import { useEffect, useState, lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { useCurtiItineraryStartup } from "@/components/public/CurtiItineraryStartup";
import { supabase } from "@/integrations/supabase/client";
import { itineraryTranslator } from "@/i18n/publicMaterials/itinerary";

const RoteiroPublico = lazy(() => import("@/pages/RoteiroPublico"));

/**
 * Resolves itinerary by agency slug + public access code,
 * then delegates rendering to RoteiroPublico with tokenOverride.
 */
export default function RoteiroPublicoV2({
  agencySlugOverride,
  accessCodeOverride,
}: { agencySlugOverride?: string; accessCodeOverride?: string } = {}) {
  const params = useParams<{ agencySlug: string; accessCode: string }>();
  const agencySlug = agencySlugOverride ?? params.agencySlug;
  const accessCode = accessCodeOverride ?? params.accessCode;
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const singleCurtiLoader = useCurtiItineraryStartup(!loading && (!!error || !shareToken));
  const t = itineraryTranslator(null);
  const loaderBrand = usePublicLoaderBrand(agencySlug);
  const cacheKey = agencySlug && accessCode ? `c:${agencySlug}/${accessCode}` : null;

  useEffect(() => {
    if (!agencySlug || !accessCode) {
      setError(t("invalidLinkMessage"));
      setLoading(false);
      return;
    }

    const resolve = async () => {
      try {
        const { data, error: rpcError } = await supabase.rpc('get_itinerary_by_public_code' as any, {
          p_agency_slug: agencySlug,
          p_code: accessCode,
        });
        if (rpcError) throw rpcError;
        const result = data as any;
        if (result.error) throw new Error(result.error);
        // Use the share_token from the itinerary to load via existing RoteiroPublico
        const token = result.itinerary?.share_token;
        if (!token) throw new Error(t("notFoundTitle"));
        setShareToken(token);
      } catch (err: any) {
        setError(err.message || t("notFoundTitle"));
      } finally {
        setLoading(false);
      }
    };

    resolve();
  }, [agencySlug, accessCode]);

  if (loading) {
    if (singleCurtiLoader) return null;
    return (
      <AgencyBrandLoader logoUrl={loaderBrand.logoUrl} agencyName={loaderBrand.agencyName} brandColor={loaderBrand.primaryColor} cacheKey={cacheKey} />
    );
  }

  if (error || !shareToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/20 to-primary/5 p-4">
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-destructive">{error || t("notFoundTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("checkLinkMessage")}</p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={singleCurtiLoader ? null : <AgencyBrandLoader logoUrl={loaderBrand.logoUrl} agencyName={loaderBrand.agencyName} brandColor={loaderBrand.primaryColor} cacheKey={cacheKey} />}>
      <RoteiroPublico tokenOverride={shareToken} />
    </Suspense>
  );
}
