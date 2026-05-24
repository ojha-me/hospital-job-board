"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Dictionary } from "@/dictionaries/en";

export default function AdminLoginPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    import(`@/dictionaries/${locale}`).then((m) =>
      setDict(m[locale as "en" | "ne"] as Dictionary)
    );
  }, [locale]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });
      if (result?.error) {
        setError(dict?.admin.loginError ?? "Invalid username or password.");
      } else {
        router.push(`/${locale}/admin`);
        router.refresh();
      }
    });
  }

  if (!dict) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
        <Skeleton className="h-64 w-80" />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{dict.admin.loginTitle}</CardTitle>
          <CardDescription>{dict.admin.loginDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username">{dict.admin.username}</Label>
              <Input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">{dict.admin.password}</Label>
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
              {isPending ? dict.admin.signingIn : dict.admin.login}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
