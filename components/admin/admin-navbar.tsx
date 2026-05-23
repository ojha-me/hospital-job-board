"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/dictionaries/en";

export function AdminNavbar({ dict }: { dict: Dictionary }) {
  const { locale } = useParams<{ locale: string }>();
  const pathname = usePathname();

  const links = [
    { href: `/${locale}/admin`, label: dict.admin.dashboard },
    { href: `/${locale}/admin/departments`, label: dict.admin.departments },
    { href: `/${locale}/admin/jobs`, label: dict.admin.jobs },
    { href: `/${locale}/admin/applications`, label: dict.admin.applications },
  ];

  return (
    <aside className="flex w-64 flex-col border-r bg-muted/40 p-4">
      <h2 className="mb-6 text-xl font-bold">{dict.nav.admin}</h2>
      <nav className="flex flex-col gap-2">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto pt-8 space-y-2">
        <Link href={`/${locale}`} className="block text-sm text-muted-foreground hover:text-foreground">
          &larr; {dict.nav.jobs}
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => signOut({ callbackUrl: `/${locale}/admin/login` })}
        >
          <LogOut className="h-4 w-4" />
          {dict.admin.signOut}
        </Button>
      </div>
    </aside>
  );
}
