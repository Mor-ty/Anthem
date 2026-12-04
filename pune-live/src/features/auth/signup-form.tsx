"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldHint, FieldLabel } from "@/components/ui/field";
import { signupSchema, type SignupFormValues } from "@/features/auth/schemas";
import { createClient } from "@/lib/supabase/client";

export function SignupForm({
  role = "artist",
}: {
  role?: "artist" | "venue";
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signedUp, setSignedUp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: SignupFormValues) {
    setServerError(null);
    const supabase = createClient();

    if (!supabase) {
      setServerError(
        "Authentication is not configured yet. Add your Supabase environment variables to enable sign-up."
      );
      return;
    }

    setIsSubmitting(true);
    const isVenue = role === "venue";
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.name, role },
        emailRedirectTo: `${window.location.origin}${
          isVenue ? "/venue/onboarding" : "/artist/dashboard"
        }`,
      },
    });
    setIsSubmitting(false);

    if (error) {
      setServerError(error.message);
      return;
    }

    // If email confirmation is disabled, a session exists immediately.
    if (data.session) {
      router.push(role === "venue" ? "/venue/onboarding" : "/artist/dashboard");
      router.refresh();
      return;
    }

    setSignedUp(true);
  }

  if (signedUp) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-8 text-center">
        <CheckCircle2 className="size-10 text-emerald-600" />
        <div>
          <h2 className="font-display text-lg font-semibold text-ink-900">
            Check your inbox
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            We sent you a confirmation link. Click it to activate your{" "}
            {role === "venue" ? "venue" : "artist"} account, then sign in.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href={role === "venue" ? "/venue/login" : "/artist/login"}>
            Back to sign in
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <Field>
        <FieldLabel htmlFor="name">Full name / stage name</FieldLabel>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="Aarav Sharma"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
        {errors.name && <FieldError>{errors.name.message}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && <FieldError>{errors.email.message}</FieldError>}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <FieldError>{errors.password.message}</FieldError>
          ) : (
            <FieldHint>At least 8 characters.</FieldHint>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <FieldError>{errors.confirmPassword.message}</FieldError>
          )}
        </Field>
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1">
        {isSubmitting
          ? "Creating account…"
          : role === "venue"
            ? "Create venue account"
            : "Create artist account"}
      </Button>

      <p className="text-center text-sm text-ink-500">
        Already have an account?{" "}
        <Link
          href={role === "venue" ? "/venue/login" : "/artist/login"}
          className="font-medium text-violet-700 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
