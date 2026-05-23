"use client";

import { useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser } from "@/lib/actions/users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { Dictionary } from "@/dictionaries/en";

export default function RegisterPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();

  const [dict, setDict] = useState<Dictionary | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  if (!dict) {
    import(`@/dictionaries/${locale}`).then((m) => setDict(m[locale as "en" | "ne"] as Dictionary));
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError(dict!.auth.nameTooShort);
      return;
    }
    if (password.length < 6) {
      setError(dict!.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(dict!.auth.passwordMismatch);
      return;
    }

    startTransition(async () => {
      const result = await registerUser({ name: name.trim(), email, password });
      if (result.success) {
        router.push(`/${locale}/auth/login?registered=1`);
      } else if (result.error === "email_exists") {
        setError(dict!.auth.emailExists);
      } else {
        setError(result.error ?? dict!.common.error);
      }
    });
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{dict.auth.registerTitle}</CardTitle>
          <CardDescription>{dict.auth.registerDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">{dict.auth.name}</Label>
              <Input
                id="name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="email">{dict.auth.email}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">{dict.auth.password}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="confirmPassword">{dict.auth.confirmPassword}</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? dict.auth.registering : dict.auth.register}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {dict.auth.alreadyHaveAccount}{" "}
              <Link href={`/${locale}/auth/login`} className="text-primary hover:underline">
                {dict.auth.signIn}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
