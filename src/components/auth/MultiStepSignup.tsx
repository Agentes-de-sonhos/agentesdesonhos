import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Eye, EyeOff, Upload, ArrowLeft, ArrowRight, Check, User, Building2, MapPin, Camera, Mail, KeyRound, ShieldCheck } from "lucide-react";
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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Step 1: e-mail (verified with a 6-digit code before anything else)
const step1Schema = z.object({
  email: z.string().trim().email({ message: "Email inválido" }).max(255),
});

// Step 4: password, chosen only after the data is filled in
const step4Schema = z.object({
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

// Step 2: Personal data
const step2Schema = z.object({
  name: z.string().trim().min(2, { message: "Nome deve ter no mínimo 2 caracteres" }).max(100),
  phone: z.string().min(14, { message: "Telefone inválido" }),
  cpf: z.string().refine((val) => isValidCPF(val), { message: "CPF inválido" }),
});

// Step 3: Agency data
const step3Schema = z.object({
  agency_name: z.string().trim().min(2, { message: "Nome da agência é obrigatório" }).max(100),
  cnpj: z.string().refine((val) => isValidCNPJ(val), { message: "CNPJ inválido" }),
  street: z.string().trim().min(2, { message: "Rua é obrigatória" }),
  address_number: z.string().trim().min(1, { message: "Número é obrigatório" }),
  neighborhood: z.string().trim().min(2, { message: "Bairro é obrigatório" }),
  city: z.string().trim().min(2, { message: "Cidade é obrigatória" }),
  state: z.string().length(2, { message: "Estado deve ter 2 caracteres" }),
  zip_code: z.string().min(9, { message: "CEP inválido" }),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;
type Step3Data = z.infer<typeof step3Schema>;
type Step4Data = z.infer<typeof step4Schema>;

type SignupError = { message: string; code?: string; fields?: Record<string, string>; retry_after_seconds?: number };

/** Calls the signup function and returns the server's own message on failure. */
async function callSignup<T>(body: Record<string, unknown>): Promise<{ data?: T; error?: SignupError }> {
  const { data, error } = await supabase.functions.invoke("signup-email-verification", { body });
  if (!error) return { data: data as T };
  let payload: any = null;
  if (error instanceof FunctionsHttpError) payload = await error.context.json().catch(() => null);
  return {
    error: {
      message: payload?.error ?? "Não foi possível continuar. Tente novamente.",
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

const steps = [
  { id: 1, title: "E-mail", icon: Mail },
  { id: 2, title: "Dados Pessoais", icon: User },
  { id: 3, title: "Agência", icon: Building2 },
  { id: 4, title: "Senha", icon: KeyRound },
];

export function MultiStepSignup({ onComplete, onCancel }: MultiStepSignupProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  
  const [emailStage, setEmailStage] = useState<"email" | "code" | "verified">("email");
  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [verification, setVerification] = useState<{ email: string; token: string } | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [stepError, setStepError] = useState<SignupError | null>(null);
  const [step2Data, setStep2Data] = useState<Step2Data | null>(null);
  const [step3Data, setStep3Data] = useState<Step3Data | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [termsError, setTermsError] = useState(false);
  
  const { toast } = useToast();

  const handleFinalSubmitWithTerms = () => {
    if (!acceptedTerms || !acceptedPrivacy) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    void step4Form.handleSubmit(handleFinalSubmit)();
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  const step1Form = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: { email: "" },
  });

  const step4Form = useForm<Step4Data>({
    resolver: zodResolver(step4Schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const step2Form = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: { name: "", phone: "", cpf: "" },
  });

  const step3Form = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: { 
      agency_name: "", cnpj: "", street: "", address_number: "", 
      neighborhood: "", city: "", state: "", zip_code: "" 
    },
  });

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

  const sendCode = async (email: string) => {
    setIsLoading(true);
    setStepError(null);
    const { error } = await callSignup({ action: "send", email });
    setIsLoading(false);
    if (error && error.code !== "cooldown") {
      setStepError(error);
      return;
    }
    // On cooldown a code was already sent moments ago: let her type it.
    setPendingEmail(email);
    setCode("");
    setEmailStage("code");
    setResendIn(error?.retry_after_seconds ?? 60);
  };

  const handleStep1Submit = (data: Step1Data) => {
    const email = data.email.trim().toLowerCase();
    if (verification?.email === email) {
      setEmailStage("verified");
      return;
    }
    void sendCode(email);
  };

  const handleVerifyCode = async (value: string) => {
    if (value.length !== 6 || isLoading) return;
    setIsLoading(true);
    setStepError(null);
    const { data, error } = await callSignup<{ token: string }>({ action: "verify", email: pendingEmail, code: value });
    setIsLoading(false);
    if (error || !data?.token) {
      setCode("");
      setStepError(error ?? { message: "Não foi possível confirmar o código." });
      return;
    }
    setVerification({ email: pendingEmail, token: data.token });
    setEmailStage("verified");
    setCurrentStep(2);
  };

  const changeEmail = () => {
    setVerification(null);
    setCode("");
    setStepError(null);
    setEmailStage("email");
  };

  const handleStep2Submit = (data: Step2Data) => {
    setStep2Data(data);
    setCurrentStep(3);
  };

  const handleStep3Submit = (data: Step3Data) => {
    setStep3Data(data);
    setCurrentStep(4);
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

  const handleFinalSubmit = async (passwordData: Step4Data) => {
    if (!verification || !step2Data || !step3Data) return;

    setIsLoading(true);
    setStepError(null);

    try {
      // 1. The server creates the account only now, with the e-mail already verified.
      const { error } = await callSignup({
        action: "complete",
        email: verification.email,
        token: verification.token,
        password: passwordData.password,
        accepted_terms: true,
        profile: { ...step2Data, ...step3Data },
      });

      if (error) {
        if (error.code === "verification_expired") {
          changeEmail();
          step1Form.setValue("email", verification.email);
          setCurrentStep(1);
          setStepError(error);
        } else if (error.code === "invalid_password") {
          step4Form.setError("password", { message: error.fields?.password ?? error.message });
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
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Ocorreu um erro ao criar a conta.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    setStepError(null);
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      onCancel();
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="flex justify-between mb-8">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                  currentStep >= step.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/30 text-muted-foreground"
                }`}
              >
                {currentStep > step.id ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <step.icon className="h-5 w-5" />
                )}
              </div>
              <span className={`mt-2 text-xs font-medium ${
                currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
              }`}>
                {step.title}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`mx-2 h-0.5 w-8 sm:w-12 ${
                currentStep > step.id ? "bg-primary" : "bg-muted-foreground/30"
              }`} />
            )}
          </div>
        ))}
      </div>

      {stepError && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <p>{stepError.message}</p>
          {stepError.fields && stepError.code === "invalid_profile" && (
            <ul className="mt-1 list-disc pl-5">
              {Object.values(stepError.fields).map((message) => <li key={message}>{message}</li>)}
            </ul>
          )}
          {stepError.code === "already_registered" && (
            <button type="button" onClick={onCancel} className="mt-2 font-medium underline underline-offset-2">
              Ir para o login
            </button>
          )}
        </div>
      )}

      {/* Step 1: e-mail + verification code */}
      {currentStep === 1 && emailStage === "email" && (
        <Form {...step1Form}>
          <form onSubmit={step1Form.handleSubmit(handleStep1Submit)} className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold">Verifique o seu e-mail</h3>
              <p className="text-sm text-muted-foreground">
                Vamos enviar um código de 6 dígitos para confirmar que o e-mail é seu.
              </p>
            </div>
            <FormField
              control={step1Form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="seu@email.com" autoComplete="email" {...field} />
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
                Enviar código
              </Button>
            </div>
          </form>
        </Form>
      )}

      {currentStep === 1 && emailStage === "code" && (
        <form
          className="space-y-5"
          onSubmit={(event) => { event.preventDefault(); void handleVerifyCode(code); }}
        >
          <div className="space-y-1">
            <h3 className="text-base font-semibold">Digite o código de verificação</h3>
            <p className="text-sm text-muted-foreground">
              Enviamos um código de 6 dígitos para <span className="font-medium text-foreground">{pendingEmail}</span>.
              Ele vale por 10 minutos. Confira também a caixa de spam.
            </p>
          </div>
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(value) => { setCode(value); setStepError(null); }}
              onComplete={(value) => void handleVerifyCode(value)}
              disabled={isLoading}
              autoFocus
              inputMode="numeric"
              aria-label="Código de verificação"
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot key={index} index={index} className="h-12 w-11 text-lg" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <div className="flex flex-col items-center gap-2 text-sm">
            <button
              type="button"
              className="font-medium text-primary underline-offset-2 hover:underline disabled:text-muted-foreground disabled:no-underline"
              disabled={resendIn > 0 || isLoading}
              onClick={() => void sendCode(pendingEmail)}
            >
              {resendIn > 0 ? `Reenviar código em ${resendIn}s` : "Reenviar código"}
            </button>
            <button type="button" className="text-muted-foreground hover:text-foreground" onClick={changeEmail}>
              Usar outro e-mail
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={changeEmail} className="flex-1" disabled={isLoading}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading || code.length !== 6}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirmar código
            </Button>
          </div>
        </form>
      )}

      {currentStep === 1 && emailStage === "verified" && verification && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-500/40 bg-emerald-50 p-4 text-sm dark:bg-emerald-950/30">
            <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
            <div>
              <p className="font-medium">E-mail verificado</p>
              <p className="text-muted-foreground">{verification.email}</p>
            </div>
          </div>
          <div className="text-center">
            <button type="button" className="text-sm text-muted-foreground hover:text-foreground" onClick={changeEmail}>
              Usar outro e-mail
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancelar
            </Button>
            <Button type="button" className="flex-1" onClick={() => setCurrentStep(2)}>
              Próximo <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Personal Data */}
      {currentStep === 2 && (
        <Form {...step2Form}>
          <form onSubmit={step2Form.handleSubmit(handleStep2Submit)} className="space-y-4">
            {/* Avatar Upload */}
            <div className="flex justify-center mb-4">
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
            <p className="text-center text-sm text-muted-foreground mb-4">Foto de perfil (opcional)</p>

            <FormField
              control={step2Form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome Completo</FormLabel>
                  <FormControl>
                    <Input placeholder="Seu nome completo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={step2Form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Telefone / WhatsApp</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="(00) 00000-0000"
                      {...field}
                      onChange={(e) => field.onChange(formatPhone(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={step2Form.control}
              name="cpf"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CPF</FormLabel>
                  <FormControl>
                    <Input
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
              <Button type="button" variant="outline" onClick={goBack} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
              </Button>
              <Button type="submit" className="flex-1">
                Próximo <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </Form>
      )}

      {/* Step 3: Agency Data */}
      {currentStep === 3 && (
        <Form {...step3Form}>
          <form onSubmit={step3Form.handleSubmit(handleStep3Submit)} className="space-y-4">
            {/* Logo Upload */}
            <div className="flex justify-center mb-4">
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
            <p className="text-center text-sm text-muted-foreground mb-4">Logo da agência (opcional)</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
                control={step3Form.control}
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
              <Button type="button" variant="outline" onClick={goBack} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
              </Button>
              <Button type="submit" className="flex-1">
                Próximo <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </Form>
      )}

      {/* Step 4: Review */}
      {currentStep === 4 && verification && step2Data && step3Data && (
        <div className="space-y-6">
          <div className="flex justify-center gap-6">
            {avatarPreview && (
              <div className="text-center">
                <Avatar className="h-16 w-16 mx-auto">
                  <AvatarImage src={avatarPreview} />
                </Avatar>
                <p className="text-xs text-muted-foreground mt-1">Foto</p>
              </div>
            )}
            {logoPreview && (
              <div className="text-center">
                <div className="h-16 w-16 mx-auto rounded-lg border overflow-hidden bg-white">
                  <img src={logoPreview} alt="Logo" className="h-full w-full object-contain" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Logo</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border p-4 space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> E-mail verificado
              </h4>
              <p className="text-sm text-muted-foreground">{verification.email}</p>
            </div>

            <div className="rounded-lg border p-4 space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <User className="h-4 w-4" /> Dados Pessoais
              </h4>
              <div className="text-sm space-y-1">
                <p><span className="text-muted-foreground">Nome:</span> {step2Data.name}</p>
                <p><span className="text-muted-foreground">Telefone:</span> {step2Data.phone}</p>
                <p><span className="text-muted-foreground">CPF:</span> {step2Data.cpf}</p>
              </div>
            </div>

            <div className="rounded-lg border p-4 space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4" /> Dados da Agência
              </h4>
              <div className="text-sm space-y-1">
                <p><span className="text-muted-foreground">Agência:</span> {step3Data.agency_name}</p>
                <p><span className="text-muted-foreground">CNPJ:</span> {step3Data.cnpj}</p>
                <p className="flex items-start gap-1">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <span>
                    {step3Data.street}, {step3Data.address_number} - {step3Data.neighborhood}, {step3Data.city}/{step3Data.state} - {step3Data.zip_code}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <Form {...step4Form}>
            <form
              className="space-y-4"
              onSubmit={(event) => { event.preventDefault(); handleFinalSubmitWithTerms(); }}
            >
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Crie a sua senha</h3>
                <p className="text-sm text-muted-foreground">Mínimo de 8 caracteres, com letra e número.</p>
              </div>
              <FormField
                control={step4Form.control}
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
                          {...field}
                        />
                      </FormControl>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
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
                control={step4Form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar Senha</FormLabel>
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

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={goBack} className="flex-1" disabled={isLoading}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
            <Button onClick={handleFinalSubmitWithTerms} className="flex-1" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando conta...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Criar Conta
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
