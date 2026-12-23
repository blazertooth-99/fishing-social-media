"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import GoogleLoginButtonN from "@/app/components/auth/GoogleLoginButtonN";
import { prefersReducedMotion } from "@/lib/gsap";

export default function LoginForm() {
  const formRef = useRef<HTMLDivElement>(null);

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from(".login-field", {
        y: 12,
        opacity: 0,
        duration: 0.35,
        stagger: 0.06,
        delay: 0.15,
        ease: "power2.out",
        force3D: true,
        clearProps: "transform,opacity",
      });
    }, formRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={formRef}>
      <div className="mb-7 sm:mb-8">
        <p className="mb-2.5 text-sm font-semibold text-link">
          Welcome back
        </p>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
          Welcome back,
          <br />
          <span className="text-link">Angler.</span>
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Sign in to continue your fishing journey and see what your community
          is catching.
        </p>
      </div>

      <form className="space-y-4 sm:space-y-5">
        {/* EMAIL */}
        <div className="login-field space-y-2">
          <Label htmlFor="email">Email address</Label>

          <div className="relative">
            <Mail
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              className="h-12 rounded-xl border-border bg-background pl-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />
          </div>
        </div>

        {/* PASSWORD */}
        <div className="login-field space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>

            <Link
              href="/forgot-password"
              className="text-xs font-medium text-link hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <div className="relative">
            <LockKeyhole
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              className="h-12 rounded-xl border-border bg-background pl-10 pr-12 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />

            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {/* SIGN IN */}
        <div className="login-field">
          <Button
            type="submit"
            className="group h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Sign in
            <ArrowRight
              size={17}
              aria-hidden="true"
              className="ml-2 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Button>
        </div>
      </form>

      {/* DIVIDER */}
      <div className="my-6 flex items-center gap-4 sm:my-7">
        <Separator className="flex-1" />

        <span className="text-xs text-muted-foreground">OR</span>

        <Separator className="flex-1" />
      </div>

      <div className="relative mx-auto items-center justify-center">
        {/* GOOGLE */}
        <GoogleLoginButtonN />
      </div>

      {/* REGISTER */}
      <p className="mt-7 text-center text-sm text-muted-foreground sm:mt-8">
        New to Fishman?{" "}
        <Link
          href="/register"
          className="font-semibold text-link hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
