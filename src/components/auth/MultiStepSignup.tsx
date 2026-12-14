import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Eye, EyeOff, Upload, ArrowLeft, ArrowRight, Check, Building2, Camera, ShieldCheck, Circle } from "lucide-react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { isValidCPF, isValidCNPJ, formatCPF, formatCNPJ, formatPhone, formatCEP } from "@/lib/validators";
import {
  SIGNUP_STEPS, canEnterSignupStep, firstStepWithErrors, isEmailVerified, normalizeSignupEmail,
  signupFieldStep, type SignupVerification,
} from "@/lib/signupFlow";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Etapa 1: dados iniciais. O código de confirmação vai para este e-mail.
const initialSchema = z.object({
  name: z.string().trim().min(2, { message: "Informe seu nome completo" }).max(100, { message: "Nome muito longo" }),
  email: z.string().trim().email({ message: "E-mail inválido" }).max(255, { message: "E-mail muito longo" }),
  phone: z.string().min(14, { message: "WhatsApp inválido" }),
});

// Etapa 3: dados pessoais que faltam (nome, e-mail e WhatsApp já foram pedidos).
const personalSchema = z.object({
  cpf: z.string().refine((val) => isValidCPF(val), { message: "CPF inválido" }),
});

// Etapa 4: dados da agência.
const agencySchema = z.object({
  agency_name: z.string().trim().min(2, { message: "Nome da agência é obrigatório" }).max(100),
  cnpj: z.string().refine((val) => isValidCNPJ(val), { message: "CNPJ inválido" }),
  street: z.string().trim().min(2, { message: "Rua é obrigatória" }),
  address_number: z.string().trim().min(1, { message: "Número é obrigatório" }),
  neighborhood: z.string().trim().min(2, { message: "Bairro é obrigatório" }),
  city: z.string().trim().min(2, { message: "Cidade é obrigatória" }),
  state: z.string().length(2, { message: "Estado deve ter 2 caracteres" }),
  zip_code: z.string().min(9, { message: "CEP inválido" }),
});

// Etapa 5: a senha fica para o final.
const passwordSchema = z.object({
  password: z.string()
    .min(8, { message: "Senha deve ter no mínimo 8 caracteres" })
    .max(72, { message: "Senha deve ter no máximo 72 caracteres" })
    .regex(/[a-zA-Z]/, { message: "Senha deve conter pelo menos 1 letra" })
    .regex(/[0-9]/, { message: "Senha deve conter pelo menos 1 número" }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"],
});

type InitialData = z.infer<typeof initialSchema>;
type PersonalData = z.infer<typeof personalSchema>;
type AgencyData = z.infer<typeof agencySchema>;
type PasswordData = z.infer<typeof passwordSchema>;

type SignupError = { message: string; code?: string; fields?: Record<string, string>; retry_after_seconds?: number };

/** Calls the signup function and returns the server's own message on failure. */
async function callSignup<T>(body: Record<string, unknown>): Promise<{ data?: T; error?: SignupError }> {
  const { data, error } = await supabase.functions.invoke("signup-email-verification", { body });
  if (!error) return { data: data as T };
  let payload: any = null;
  if (error instanceof FunctionsHttpError) payload = await error.context.json().catch(() => null);
  return {
    error: {
      message: payload?.error ?? "Não foi possível continuar. Verifique sua conexão e tente novamente.",
      code: payload?.code,
      fields: payload?.fields,
      retry_after_seconds: payload?.retry_after_seconds,
    },
  };
}

interface MultiStepSignupProps {
  onComplete: () => void;
  onCancel: () => void;
}

const TOTAL_STEPS = SIGNUP_STEPS.length;

function Requirement({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-2 ${met ? "text-emerald-600" : "text-muted-foreground"}`}>
      {met ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Circle className="h-3.5 w-3.5" aria-hidden="true" />}
      <span>{children}</span>
      <span className="sr-only">{met ? "(atendido)" : "(pendente)"}</span>
    </li>
  );
}

export function MultiStepSignup({ onComplete, onCancel }: MultiStepSignupProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [verification, setVerification] = useState<SignupVerification | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [stepError, setStepError] = useState<SignupError | null>(null);
  const [codeError, setCodeError] = useState<SignupError | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [termsError, setTermsError] = useState(false);
  // Guards the final submit against a double click before the button disables.
  const submittingRef = useRef(false);

  const { toast } = useToast();

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const initialForm = useForm<InitialData>({
    resolver: zodResolver(initialSchema),
    defaultValues: { name: "", email: "", phone: "" },
  });

  const personalForm = useForm<PersonalData>({
    resolver: zodResolver(personalSchema),
    defaultValues: { cpf: "" },
  });

  const agencyForm = useForm<AgencyData>({
    resolver: zodResolver(agencySchema),
    defaultValues: {
      agency_name: "", cnpj: "", street: "", address_number: "",
      neighborhood: "", city: "", state: "", zip_code: "",
    },
  });

  const passwordForm = useForm<PasswordData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const password = passwordForm.watch("password") ?? "";
  const confirmPassword = passwordForm.watch("confirmPassword") ?? "";
  const emailVerified = isEmailVerified(verification, pendingEmail);

  const goToStep = (step: number) => {
    setStepError(null);
    setCurrentStep(canEnterSignupStep(step, verification, pendingEmail) ? step : 2);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  /** Sends (or resends) the code. Returns true when the person can type a code. */
  const sendCode = async (email: string, fromStep: 1 | 2) => {
    if (isLoading) return;
    setIsLoading(true);
    setStepError(null);
    setCodeError(null);
    const { error } = await callSignup({ action: "send", email });
    setIsLoading(false);
    if (error && error.code !== "cooldown") {
      const emailMessage = Array.isArray(error.fields?.email) ? error.fields.email[0] : error.fields?.email;
      if (fromStep === 1 && emailMessage) initialForm.setError("email", { message: emailMessage });
      else if (fromStep === 1) setStepError(error);
      else setCodeError(error);
      return;
    }
    // On cooldown a code was already sent moments ago: let her type it.
    setPendingEmail(email);
    setCode("");
    setResendIn(error?.retry_after_seconds ?? 60);
    setCurrentStep(2);
  };

  const handleInitialSubmit = (data: InitialData) => {
    const email = normalizeSignupEmail(data.email);
    if (isEmailVerified(verification, email)) {
      setPendingEmail(email);
      setStepError(null);
      setCurrentStep(3);
      return;
    }
    // A different address invalidates the earlier confirmation.
    setVerification(null);
    void sendCode(email, 1);
  };

  const handleVerifyCode = async (value: string) => {
    if (value.length !== 6 || isLoading) return;
    setIsLoading(true);
    setCodeError(null);
    const { data, error } = await callSignup<{ token: string }>({ action: "verify", email: pendingEmail, code: value });
    setIsLoading(false);
    if (error || !data?.token) {
      setCode("");
      setCodeError(error ?? { message: "Não foi possível confirmar o código." });
      return;
    }
    setVerification({ email: pendingEmail, token: data.token });
    setCurrentStep(3);
  };

  /** Back to step 1 to fix the address; name and WhatsApp stay as typed. */
  const correctEmail = () => {
    setVerification(null);
    setCode("");
    setCodeError(null);
    setStepError(null);
    setCurrentStep(1);
    window.setTimeout(() => initialForm.setFocus("email"), 0);
  };

  const uploadFile = async (file: File, bucket: string, userId: string): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    const { error } = await supabase.storage.from(bucket).upload(fileName, file);
    if (error) {
      console.error("Upload error:", error);
      return null;
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  };

  /** Shows what the server refused beside each field and opens the first step affected. */
  const applyFieldErrors = (fields: Record<string, string>) => {
    for (const [field, message] of Object.entries(fields)) {
      const step = signupFieldStep(field);
      if (step === 1) initialForm.setError(field as keyof InitialData, { message });
      else if (step === 3) personalForm.setError(field as keyof PersonalData, { message });
      else if (step === 4) agencyForm.setError(field as keyof AgencyData, { message });
    }
    const step = firstStepWithErrors(fields);
    if (step && step < 5) setCurrentStep(step);
  };

  const handleFinalSubmit = async (passwordData: PasswordData) => {
    if (!verification || submittingRef.current) return;
    submittingRef.current = true;
    setIsLoading(true);
    setStepError(null);

    try {
      const initial = initialForm.getValues();
      // 1. The server creates the account only now, with the e-mail already verified.
      const { error } = await callSignup({
        action: "complete",
        email: verification.email,
        token: verification.token,
        password: passwordData.password,
        accepted_terms: true,
        profile: {
          name: initial.name, phone: initial.phone,
          ...personalForm.getValues(), ...agencyForm.getValues(),
        },
      });

      if (error) {
        if (error.code === "verification_expired") {
          setVerification(null);
          setCode("");
          setCurrentStep(1);
          setStepError({ ...error, message: "A confirmação do e-mail expirou. Clique em Continuar para receber um novo código; seus dados foram mantidos." });
        } else if (error.code === "invalid_password") {
          passwordForm.setError("password", { message: error.fields?.password ?? error.message });
        } else if (error.code === "invalid_profile" && error.fields) {
          applyFieldErrors(error.fields);
          setStepError({ message: "Revise os campos destacados." });
        } else {
          setStepError(error);
        }
        return;
      }

      // 2. Sign in right away; photo and logo need the signed-in user.
      const { data: signIn, error: signInError } = await supabase.auth.signInWithPassword({
        email: verification.email,
        password: passwordData.password,
      });

      if (signInError || !signIn.user) {
        onComplete();
        return;
      }

      const userId = signIn.user.id;
      const avatarUrl = avatarFile ? await uploadFile(avatarFile, "avatars", userId) : null;
      const logoUrl = logoFile ? await uploadFile(logoFile, "avatars", userId) : null;
      if (avatarUrl || logoUrl) {
        const { error: profileError } = await supabase.from("profiles").update({
          ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
          ...(logoUrl ? { agency_logo_url: logoUrl } : {}),
        }).eq("user_id", userId);
        if (profileError) console.error("Profile image error:", profileError);
      }

      toast({ title: "Conta criada com sucesso!", description: "Seu e-mail já está verificado." });
    } catch (error) {
      console.error("Signup error:", error);
      setStepError({ message: "Não foi possível concluir agora. Seus dados foram mantidos; tente novamente." });
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleFinalSubmitWithTerms = () => {
    if (!acceptedTerms || !acceptedPrivacy) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    void passwordForm.handleSubmit(handleFinalSubmit)();
  };

  const step = SIGNUP_STEPS[currentStep - 1];

  return (
    <div className="space-y-6">
      {/* Progress */}
      <nav aria-label="Etapas do cadastro" className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Etapa {currentStep} de {TOTAL_STEPS}
          <span className="sm:hidden"> · <span className="font-medium text-foreground">{step.short}</span></span>
        </p>
        <ol className="flex gap-1.5 sm:gap-2">
          {SIGNUP_STEPS.map((item) => {
            const state = currentStep > item.id ? "done" : currentStep === item.id ? "current" : "todo";
            return (
              <li key={item.id} className="min-w-0 flex-1" aria-current={state === "current" ? "step" : undefined}>
                <div className={`h-1.5 rounded-full transition-colors ${state === "todo" ? "bg-muted-foreground/20" : "bg-primary"}`} />
                <span className={`mt-2 hidden items-center gap-1 text-xs sm:flex ${
                  state === "current" ? "font-semibold text-foreground" : state === "done" ? "text-foreground" : "text-muted-foreground"
                }`}>
                  {state === "done" && <Check className="h-3 w-3 flex-shrink-0 text-primary" aria-hidden="true" />}
                  <span className="truncate">{item.short}</span>
                </span>
                <span className="sr-only sm:hidden">{item.short}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="space-y-1">
        <h3 className="text-lg font-semibold">{step.title}</h3>
        <p className="text-sm text-muted-foreground">
          {currentStep === 1 && "Vamos enviar um código de confirmação para o seu e-mail."}
          {currentStep === 2 && !emailVerified && (
            <>Enviamos um código de 6 dígitos para <span className="break-all font-medium text-foreground">{pendingEmail}</span>. Ele vale por 10 minutos. Confira também a caixa de spam.</>
          )}
          {currentStep === 2 && emailVerified && "Seu e-mail já está confirmado."}
          {currentStep === 3 && "Dados de quem responde pela conta."}
          {currentStep === 4 && "Informações da sua agência de viagens."}
          {currentStep === 5 && "Último passo: escolha a senha de acesso."}
        </p>
      </div>

      {stepError && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <p>{stepError.message}</p>
          {(stepError.code === "already_registered" || stepError.code === "already_completed") && (
            <button type="button" onClick={onCancel} className="mt-2 font-medium underline underline-offset-2">
              Ir para o login
            </button>
          )}
        </div>
      )}

      {/* Step 1: initial data */}
      {currentStep === 1 && (
        <Form {...initialForm}>
          <form id="signup-initial-form" onSubmit={initialForm.handleSubmit(handleInitialSubmit)} className="space-y-4" noValidate>
            <FormField
              control={initialForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="signup-name">Nome completo</FormLabel>
                  <FormControl id="signup-name">
                    <Input id="signup-name" placeholder="Seu nome completo" autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={initialForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="signup-email">E-mail</FormLabel>
                  <FormControl id="signup-email">
                    <Input id="signup-email" type="email" placeholder="seu@email.com" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={initialForm.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="signup-phone">WhatsApp</FormLabel>
                  <FormControl id="signup-phone">
                    <Input
                      id="signup-phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="(00) 00000-0000"
                      autoComplete="tel-national"
                      {...field}
                      onChange={(e) => field.onChange(formatPhone(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onCancel} className="flex-1" disabled={isLoading}>
                Cancelar
              </Button>
              <Button type="submit" className="flex-1" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Continuar
                {!isLoading && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </div>
          </form>
        </Form>
      )}

      {/* Step 2: confirmation code */}
      {currentStep === 2 && !emailVerified && (
        <form
          className="space-y-5"
          onSubmit={(event) => { event.preventDefault(); void handleVerifyCode(code); }}
        >
          <div className="space-y-2">
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={code}
                onChange={(value) => { setCode(value); if (value) setCodeError(null); }}
                onComplete={(value) => void handleVerifyCode(value)}
                disabled={isLoading}
                autoFocus
                inputMode="numeric"
                aria-label="Código de confirmação"
                aria-invalid={codeError ? true : undefined}
                aria-describedby={codeError ? "signup-code-error" : undefined}
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot key={index} index={index} className="h-12 w-10 text-lg sm:w-11" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            {codeError && (
              <div id="signup-code-error" role="alert" className="text-center text-sm font-medium text-destructive">
                <p>{codeError.message}</p>
                {codeError.code === "already_registered" && (
                  <button type="button" onClick={onCancel} className="mt-1 underline underline-offset-2">
                    Ir para o login
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
            <button
              type="button"
              className="font-medium text-primary underline-offset-2 hover:underline disabled:text-muted-foreground disabled:no-underline"
              disabled={resendIn > 0 || isLoading}
              onClick={() => void sendCode(pendingEmail, 2)}
            >
              {resendIn > 0 ? `Reenviar código em ${resendIn}s` : "Reenviar código"}
            </button>
            <button
              type="button"
              className="font-medium text-primary underline-offset-2 hover:underline"
              disabled={isLoading}
              onClick={correctEmail}
            >
              Corrigir e-mail
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => goToStep(1)} className="flex-1" disabled={isLoading}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading || code.length !== 6}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Continuar
            </Button>
          </div>
        </form>
      )}

      {currentStep === 2 && emailVerified && verification && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-500/40 bg-emerald-50 p-4 text-sm dark:bg-emerald-950/30">
            <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
            <div className="min-w-0">
              <p className="font-medium">E-mail confirmado</p>
              <p className="break-all text-muted-foreground">{verification.email}</p>
            </div>
          </div>
          <div className="text-center">
            <button type="button" className="text-sm font-medium text-primary underline-offset-2 hover:underline" onClick={correctEmail}>
              Corrigir e-mail
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => goToStep(1)} className="flex-1">
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
            <Button type="button" className="flex-1" onClick={() => goToStep(3)}>
              Continuar <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: personal data */}
      {currentStep === 3 && (
        <Form {...personalForm}>
          <form onSubmit={personalForm.handleSubmit(() => goToStep(4))} className="space-y-4" noValidate>
            <div className="flex justify-center">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={avatarPreview || undefined} />
                  <AvatarFallback className="bg-muted">
                    <Camera className="h-8 w-8 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
                <Label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Upload className="h-4 w-4" />
                  <span className="sr-only">Enviar foto de perfil</span>
                </Label>
                <Input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
            </div>
            <p className="text-center text-sm text-muted-foreground">Foto de perfil (opcional)</p>

            <FormField
              control={personalForm.control}
              name="cpf"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CPF</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="000.000.000-00"
                      {...field}
                      onChange={(e) => field.onChange(formatCPF(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => goToStep(2)} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
              </Button>
              <Button type="submit" className="flex-1">
                Continuar <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </Form>
      )}

      {/* Step 4: agency data */}
      {currentStep === 4 && (
        <Form {...agencyForm}>
          <form onSubmit={agencyForm.handleSubmit(() => goToStep(5))} className="space-y-4" noValidate>
            <div className="flex justify-center">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/50 overflow-hidden">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo" className="h-full w-full object-contain" />
                  ) : (
                    <Building2 className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <Label
                  htmlFor="logo-upload"
                  className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Upload className="h-4 w-4" />
                  <span className="sr-only">Enviar logo da agência</span>
                </Label>
                <Input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoChange}
                />
              </div>
            </div>
            <p className="text-center text-sm text-muted-foreground">Logo da agência (opcional)</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={agencyForm.control}
                name="agency_name"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Nome da Agência</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome da sua agência" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="cnpj"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>CNPJ</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="00.000.000/0000-00"
                        {...field}
                        onChange={(e) => field.onChange(formatCNPJ(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="zip_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CEP</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="00000-000"
                        {...field}
                        onChange={(e) => field.onChange(formatCEP(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="UF"
                        maxLength={2}
                        {...field}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cidade</FormLabel>
                    <FormControl>
                      <Input placeholder="Cidade" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="neighborhood"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bairro</FormLabel>
                    <FormControl>
                      <Input placeholder="Bairro" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="street"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rua</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome da rua" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={agencyForm.control}
                name="address_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número</FormLabel>
                    <FormControl>
                      <Input placeholder="Nº" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => goToStep(3)} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
              </Button>
              <Button type="submit" className="flex-1">
                Continuar <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </Form>
      )}

      {/* Step 5: password */}
      {currentStep === 5 && (
        <div className="space-y-5">
          <Form {...passwordForm}>
            <form
              className="space-y-4"
              noValidate
              onSubmit={(event) => { event.preventDefault(); handleFinalSubmitWithTerms(); }}
            >
              <div id="signup-password-rules" className="rounded-lg border bg-muted/40 p-3 text-sm">
                <p className="mb-2 font-medium">Sua senha precisa ter:</p>
                <ul className="space-y-1">
                  <Requirement met={password.length >= 8 && password.length <= 72}>No mínimo 8 caracteres</Requirement>
                  <Requirement met={/[a-zA-Z]/.test(password)}>Pelo menos 1 letra</Requirement>
                  <Requirement met={/[0-9]/.test(password)}>Pelo menos 1 número</Requirement>
                  <Requirement met={password.length > 0 && password === confirmPassword}>Confirmação igual à senha</Requirement>
                </ul>
              </div>
              <FormField
                control={passwordForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          autoComplete="new-password"
                          className="pr-11"
                          {...field}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        aria-pressed={showPassword}
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar senha</FormLabel>
                    <FormControl>
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
            </form>
          </Form>


          {/* Terms & Privacy checkboxes */}
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="accept-terms"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-primary cursor-pointer"
              />
              <label htmlFor="accept-terms" className="text-sm leading-relaxed cursor-pointer">
                Li e aceito os{" "}
                <a
                  href="/termosdeuso"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary/80"
                >
                  Termos de Uso
                </a>
              </label>
            </div>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="accept-privacy"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border accent-primary cursor-pointer"
              />
              <label htmlFor="accept-privacy" className="text-sm leading-relaxed cursor-pointer">
                Li e aceito as{" "}
                <a
                  href="/politicasdeprivacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary/80"
                >
                  Políticas de Privacidade
                </a>
              </label>
            </div>
            {termsError && (
              <p className="text-sm text-destructive font-medium">
                Você deve aceitar os Termos de Uso e as Políticas de Privacidade para continuar.
              </p>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => goToStep(4)} className="flex-1" disabled={isLoading}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
            <Button onClick={handleFinalSubmitWithTerms} className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Concluindo...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Concluir cadastro
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
