"use client";

import React, { useState, useActionState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { loginAction, type LoginState } from "./actions";

const inputClass =
  "h-10 w-full rounded-md border border-[#E2E8F0] bg-white pl-9 text-sm text-[#172033] " +
  "placeholder:text-[#64748B] dark:placeholder:text-slate-400 transition-colors " +
  "focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 " +
  "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

const labelClass = "mb-1.5 block text-[13px] font-medium text-[#172033] dark:text-slate-200";

function LoginForm() {
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect") || "/";
  const redirectUrl = rawRedirect === "/dashboard" ? "/" : rawRedirect;

  const [state, formAction, isPending] = useActionState<LoginState | null, FormData>(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full max-w-md">
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <header className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#2563EB] text-white font-bold text-lg">
            F
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#172033] dark:text-white">
            Sign in to FLOQ
          </h1>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Access your logistics and supply chain workspace
          </p>
        </header>

        {state?.error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-[#B91C1C] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold">Sign in failed</p>
              <p className="mt-0.5 text-[12px]">{state.error}</p>
            </div>
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectUrl} />

          <div>
            <label htmlFor="email" className={labelClass}>
              Work email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-slate-400" />
              <input
                id="email"
                type="email"
                name="email"
                required
                autoComplete="email"
                defaultValue="admin@floq.com"
                placeholder="admin@floq.com"
                className={`${inputClass} pr-3`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-slate-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#64748B] dark:text-slate-400 transition-colors hover:text-[#172033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#2563EB] text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-[12px] text-[#64748B] dark:text-slate-400">
        FLOQ Logistics ERP • Enterprise Session Protection
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] p-4 dark:bg-[#0B1120]">
      <Suspense fallback={<div className="text-sm text-[#64748B]">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
