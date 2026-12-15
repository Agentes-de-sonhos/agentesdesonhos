import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AccountDisabledError, getInactiveAccountNotice } from "@/lib/accountAccessNotice";
import { clearPersonalCrmLoginControl } from "@/lib/personalCrmTab";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isNewUser: boolean;
  accountDisabledNotice: string | null;
  setAccountDisabledNotice: (message: string | null) => void;
  // Passwordless OTP
  sendOtp: (email: string) => Promise<{ error: Error | null }>;
  verifyOtp: (email: string, token: string) => Promise<{ error: Error | null }>;
  // Password-based
  signIn: (email: string, password: string) => Promise<{ error: Error | null; userId?: string | null }>;
  signUp: (email: string, password: string, name: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  setIsNewUser: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(false);
  // Transient only: never put the notice in the URL or browser storage.
  const [accountDisabledNotice, setAccountDisabledNotice] = useState<string | null>(null);

  // Ensure a profile exists after the user is authenticated.
  useEffect(() => {
    if (!user) return;

    const nameFromMetadata = String((user.user_metadata as any)?.name ?? "").trim();
    const profileName = nameFromMetadata.length >= 2 ? nameFromMetadata : "Usuário";

    const ensureProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, cpf, phone, agency_name")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error checking profile:", error);
        return;
      }

      if (!data) {
        // Create new profile
        const { error: insertError } = await supabase.from("profiles").insert({
          user_id: user.id,
          name: profileName,
        });

        if (insertError) {
          console.error("Error creating profile:", insertError);
        }
        // New user, should complete onboarding
        setIsNewUser(true);
      } else {
        // Check if profile is incomplete (missing key fields)
        const isIncomplete = !(data as any).cpf && !(data as any).phone && !(data as any).agency_name;
        setIsNewUser(isIncomplete);
      }
    };

    const t = window.setTimeout(() => {
      void ensureProfile();
    }, 0);

    return () => window.clearTimeout(t);
  }, [user]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" && typeof window !== "undefined") {
          clearPersonalCrmLoginControl(window.localStorage);
        }
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Passwordless OTP methods
  const sendOtp = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
      },
    });
    return { error: error as Error | null };
  };

  const verifyOtp = async (email: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    return { error: error as Error | null };
  };

  // Password-based methods
  const signIn = async (email: string, password: string) => {
    setAccountDisabledNotice(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return { error: error as Error | null, userId: null };

    // Check if user is active
    if (data.user) {
      const notice = await getInactiveAccountNotice(data.user.id);
      if (notice) {
        await supabase.auth.signOut();
        return {
          error: new AccountDisabledError(notice),
          userId: null,
        };
      }
    }

    return { error: null, userId: data.user?.id ?? null };
  };

  const signUp = async (email: string, password: string, name: string) => {
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          name: name.trim(),
        },
      },
    });

    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    if (typeof window !== "undefined") {
      clearPersonalCrmLoginControl(window.localStorage);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      loading, 
      isNewUser,
      accountDisabledNotice,
      setAccountDisabledNotice,
      sendOtp, 
      verifyOtp, 
      signIn, 
      signUp, 
      signOut,
      setIsNewUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
