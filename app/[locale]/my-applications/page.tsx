import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDictionary } from "@/lib/dictionaries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Locale } from "@/i18n-config";

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  RECEIVED: "default",
  REVIEWING: "secondary",
  SHORTLISTED: "outline",
  REJECTED: "destructive",
};

export default async function MyApplicationsPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect(`/${locale}/auth/login`);
  }

  const dict = await getDictionary(locale as Locale);

  const applications = await prisma.application.findMany({
    where: { applicantEmail: session.user.email },
    include: { job: { include: { department: true } } },
    orderBy: { createdAt: "desc" },
  });

  const isNe = locale === "ne";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">{dict.myApplications.title}</h1>

      {applications.length === 0 ? (
        <div className="mt-8 rounded-md border p-8 text-center text-muted-foreground">
          <p className="mb-4">{dict.myApplications.noApplications}</p>
          <Link href={`/${locale}/jobs`}>
            <Button>{dict.nav.jobs}</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-6 rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.myApplications.position}</TableHead>
                <TableHead>{dict.admin.department}</TableHead>
                <TableHead>{dict.myApplications.status}</TableHead>
                <TableHead>{dict.myApplications.appliedOn}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">
                    {isNe ? app.job.title_ne : app.job.title_en}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {isNe ? app.job.department?.name_ne : app.job.department?.name_en}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[app.status] ?? "outline"}>
                      {dict.admin.appStatuses[app.status as keyof typeof dict.admin.appStatuses] ?? app.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(app.createdAt).toLocaleDateString(isNe ? "ne-NP" : "en-NP", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell>
                    <Link href={`/${locale}/jobs/${app.job.slug}`}>
                      <Button variant="outline" size="sm">
                        {dict.myApplications.viewDetails}
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
