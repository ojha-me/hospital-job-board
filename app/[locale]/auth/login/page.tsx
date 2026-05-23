"use client";

import { Suspense, useState, useTransition } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { Dictionary } from "@/dictionaries/en";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || `/${locale}`;
  const justRegistered = searchParams.get("registered") === "1";

  const [dict, setDict] = useState<Dictionary | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // Lazy-load dictionary
  if (!dict) {
    import(`@/dictionaries/${locale}`).then((m) => setDict(m[locale as "en" | "ne"] as Dictionary));
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await signIn("credentials", {
        username: email,
        password,
        redirect: false,
      });
      if (result?.error) {
        setError(dict!.auth.loginError);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    });
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{dict.auth.signInTitle}</CardTitle>
          <CardDescription>{dict.auth.signInDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          {justRegistered && (
            <p className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">
              {dict.auth.registerSuccess}
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? dict.auth.signingIn : dict.auth.signIn}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {dict.auth.noAccount}{" "}
              <Link href={`/${locale}/auth/register`} className="text-primary hover:underline">
                {dict.auth.register}
              </Link>
            </p>
            <p className="text-center text-xs text-muted-foreground">
              <Link href={`/${locale}/admin/login`} className="hover:underline">
                {dict.auth.adminLoginLink}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
