"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { prefersReducedMotion } from "@/lib/gsap";

export default function RegisterForm() {
  const formRef = useRef<HTMLDivElement>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from(".register-field", {
        y: 12,
        opacity: 0,
        duration: 0.35,
        stagger: 0.05,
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
      {/* HEADER */}
      <div className="mb-7">
        <p className="mb-2.5 text-sm font-semibold text-link">
          Join the community
        </p>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
          Create your
          <br />
          <span className="text-link">Angler account.</span>
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Join anglers sharing catches, discovering spots, and learning from
          each other.
        </p>
      </div>

      <form className="space-y-4">
        {/* NAME */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="register-field space-y-2">
            <Label htmlFor="firstName">First name</Label>

            <div className="relative">
              <User
                size={16}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />

              <Input
                id="firstName"
                placeholder="Christian"
                className="h-11 rounded-xl border-border bg-background pl-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
              />
            </div>
          </div>

          <div className="register-field space-y-2">
            <Label htmlFor="lastName">Last name</Label>

            <Input
              id="lastName"
              placeholder="Satrio"
              className="h-11 rounded-xl border-border bg-background text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />
          </div>
        </div>

        {/* EMAIL */}
        <div className="register-field space-y-2">
          <Label htmlFor="registerEmail">Email address</Label>

          <div className="relative">
            <Mail
              size={16}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="registerEmail"
              type="email"
              placeholder="you@example.com"
              className="h-11 rounded-xl border-border bg-background pl-10 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />
          </div>
        </div>

        {/* PASSWORD */}
        <div className="register-field space-y-2">
          <Label htmlFor="registerPassword">Password</Label>

          <div className="relative">
            <LockKeyhole
              size={16}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="registerPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              className="h-11 rounded-xl border-border bg-background pl-10 pr-12 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />

            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* CONFIRM */}
        <div className="register-field space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>

          <div className="relative">
            <LockKeyhole
              size={16}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Repeat your password"
              className="h-11 rounded-xl border-border bg-background pl-10 pr-12 text-foreground shadow-none focus-visible:border-link focus-visible:ring-link/20"
            />

            <button
              type="button"
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              onClick={() => setShowConfirmPassword((value) => !value)}
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* TERMS */}
        <div className="register-field flex items-start gap-3 pt-2">
          <Checkbox
            id="terms"
            className="mt-0.5 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />

          <Label
            htmlFor="terms"
            className="cursor-pointer text-xs font-normal leading-5 text-muted-foreground"
          >
            I agree to the{" "}
            <Link
              href="/terms"
              className="font-medium text-link hover:underline"
            >
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-medium text-link hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </Label>
        </div>

        {/* SUBSCRIBE */}
        <div className="register-field flex items-center gap-3">
          <Checkbox
            id="subscribe"
            className="data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />

          <Label
            htmlFor="subscribe"
            className="cursor-pointer text-xs font-normal text-muted-foreground"
          >
            Send me fishing tips and community updates.
          </Label>
        </div>

        {/* BUTTON */}
        <div className="register-field pt-2">
          <Button
            type="submit"
            className="group h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Create account
            <ArrowRight
              size={17}
              aria-hidden="true"
              className="ml-2 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Button>
        </div>
      </form>

      {/* OR */}
      <div className="my-6 flex items-center gap-4">
        <Separator className="flex-1" />

        <span className="text-xs text-muted-foreground">OR</span>

        <Separator className="flex-1" />
      </div>

      {/* GOOGLE */}
      <Button
        variant="outline"
        className="h-11 w-full rounded-xl border-border bg-card font-medium text-foreground hover:bg-text-hover"
      >
        <span className="mr-2 font-bold">G</span>
        Sign up with Google
      </Button>

      {/* LOGIN */}
      <p className="mt-7 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-link hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
