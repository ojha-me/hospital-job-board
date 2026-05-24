"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/dictionaries/en";

export function PublicNavbar({ locale, dict }: { locale: string; dict: Dictionary }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const otherLocale = locale === "en" ? "ne" : "en";
  const isAdmin = session?.user?.role === "ADMIN";
  // Preserve current page when switching locale
  const localeSwitchHref = pathname.replace(`/${locale}`, `/${otherLocale}`);

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href={`/${locale}`} className="text-xl font-bold tracking-tight text-primary">
          {dict.brandName}
        </Link>
        <nav className="flex items-center gap-4">
          <Link href={`/${locale}/jobs`} className="text-sm font-medium text-foreground/80 hover:text-foreground">
            {dict.nav.jobs}
          </Link>

          {isAdmin && (
            <Link href={`/${locale}/admin`} className="text-sm font-medium text-foreground/80 hover:text-foreground">
              {dict.nav.admin}
            </Link>
          )}

          {session && !isAdmin && (
            <Link href={`/${locale}/my-applications`} className="text-sm font-medium text-foreground/80 hover:text-foreground">
              {dict.nav.myApplications}
            </Link>
          )}

          {session ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">{session.user?.name}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: `/${locale}` })}
              >
                {dict.nav.signOut}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href={`/${locale}/auth/login`}>
                <Button variant="ghost" size="sm">
                  {dict.nav.signIn}
                </Button>
              </Link>
              <Link href={`/${locale}/auth/register`}>
                <Button size="sm">
                  {dict.nav.register}
                </Button>
              </Link>
            </div>
          )}

          <Link
            href={localeSwitchHref}
            className="rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted"
          >
            {otherLocale.toUpperCase()}
          </Link>
        </nav>
      </div>
    </header>
  );
}
