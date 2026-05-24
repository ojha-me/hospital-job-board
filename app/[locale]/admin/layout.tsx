import { getDictionary } from "@/lib/dictionaries";
import { AdminNavbar } from "@/components/admin/admin-navbar";

export default async function AdminLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const dict = await getDictionary(locale as import("@/i18n-config").Locale);

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <AdminNavbar dict={dict} />
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
