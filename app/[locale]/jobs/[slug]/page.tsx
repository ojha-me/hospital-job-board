import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { getJobBySlug } from "@/lib/actions/jobs";
import { getDictionary } from "@/lib/dictionaries";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/i18n-config";

export default async function JobDetailPage({
  params: { locale, slug },
}: {
  params: { locale: string; slug: string };
}) {
  const dict = await getDictionary(locale as Locale);
  const result = await getJobBySlug(slug);
  if (!result.success || !result.data) notFound();
  const job = result.data;

  // Check if the logged-in user has already applied
  const session = await getServerSession(authOptions);
  let hasApplied = false;
  if (session?.user?.email) {
    const existing = await prisma.application.findFirst({
      where: { jobId: job.id, applicantEmail: session.user.email.toLowerCase() },
      select: { id: true },
    });
    hasApplied = !!existing;
  }

  const isNe = locale === "ne";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4">
        <Link href={`/${locale}/jobs`} className="text-sm text-muted-foreground hover:text-foreground">
          &larr; {dict.nav.jobs}
        </Link>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">
              {isNe ? job.title_ne : job.title_en}
            </CardTitle>
            <Badge variant={job.isTalentPool ? "secondary" : "default"}>
              {job.isTalentPool ? dict.jobBoard.talentPools : dict.jobBoard.activeVacancies}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            <span>{isNe ? job.department?.name_ne : job.department?.name_en}</span>
            <span>&middot;</span>
            <span>{dict.admin.levels[job.level as keyof typeof dict.admin.levels] ?? job.level}</span>
            {job.closesAt && (
              <>
                <span>&middot;</span>
                <span>
                  {dict.admin.closesAt}:{" "}
                  {new Date(job.closesAt).toLocaleDateString(isNe ? "ne-NP" : "en-NP", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold">{dict.jobBoard.description}</h3>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">
              {isNe ? job.description_ne : job.description_en}
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold">{dict.jobBoard.requirements}</h3>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">
              {isNe ? job.requirements_ne : job.requirements_en}
            </p>
          </div>
          {hasApplied ? (
            <div className="flex items-center gap-3">
              <Button size="lg" disabled className="mt-4 cursor-not-allowed opacity-60">
                {dict.jobBoard.applyNow}
              </Button>
              <p className="mt-4 text-sm text-green-600 font-medium">
                ✓ {dict.application.success}
              </p>
            </div>
          ) : (
            <Link href={`/${locale}/jobs/${slug}/apply`}>
              <Button size="lg" className="mt-4">
                {dict.jobBoard.applyNow}
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
