import type { Metadata } from "next";
import { i18n, type Locale } from "@/i18n-config";
import { getDictionary } from "@/lib/dictionaries";
import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";
import { ClientWrapper } from "./client-wrapper";
import "../globals.css";

export const metadata: Metadata = {
  title: "Hospital Job Board",
  description: "Hospital Recruitment and Talent Pipeline Platform",
};

export async function generateStaticParams() {
  return i18n.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const dict = await getDictionary(locale as Locale);

  return (
    <html lang={locale}>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <ClientWrapper>
          <PublicNavbar locale={locale} dict={dict} />
          <main className="flex-1">{children}</main>
          <PublicFooter dict={dict} />
        </ClientWrapper>
      </body>
    </html>
  );
}
