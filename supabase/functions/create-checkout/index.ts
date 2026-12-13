import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Preços oficiais de assinatura; qualquer outro identificador é recusado.
const ALLOWED_PRICE_PLANS: Record<string, string> = {
  "price_1TLxTbFkGdVt5nie0MpVjQM3": "profissional",
  "price_1TLxU4FkGdVt5nieNT6rfU3u": "premium",
  "price_1TToCFFkGdVt5nieNMQEBoo1": "profissional",
  "price_1TToClFkGdVt5niefGXbFhpe": "premium",
  "price_1UL3WmFkGdVt5nieiiPBhTvG": "premium",
  "price_1ULpgeFkGdVt5nie4zhdYYVm": "ads_essencial",
  "price_1ULq6OFkGdVt5nien9POsrh1": "ads_gestao",
  "price_1ULq7aFkGdVt5nieiHvSndPk": "ads_gestao_equipe",
  "price_1ULqgMFkGdVt5niedJ9BdITk": "ads_essencial_gestao",
  "price_1ULqhuFkGdVt5nief5qbZjCE": "ads_essencial_gestao_equipe",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated");

    const body = await req.json().catch(() => null);
    const priceId = typeof body?.priceId === "string" ? body.priceId : "";
    const plan = Object.prototype.hasOwnProperty.call(ALLOWED_PRICE_PLANS, priceId) ? ALLOWED_PRICE_PLANS[priceId] : null;
    if (!plan) {
      return new Response(JSON.stringify({ error: "Plano inválido." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId: string | undefined;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${req.headers.get("origin")}/dashboard?upgrade=success`,
      cancel_url: `${req.headers.get("origin")}/dashboard?upgrade=cancelled`,
      metadata: { user_id: user.id, plan },
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("create-checkout error:", error);
    return new Response(JSON.stringify({ error: "Erro ao processar pagamento. Tente novamente." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
