import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobBySlug } from "@/lib/actions/jobs";
import { getDictionary } from "@/lib/dictionaries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function JobDetailPage({
  params: { locale, slug },
}: {
  params: { locale: string; slug: string };
}) {
  const dict = await getDictionary(locale as any);
  const result = await getJobBySlug(slug);
  if (!result.success || !result.data) notFound();
  const job = result.data;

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
              {locale === "ne" ? job.title_ne : job.title_en}
            </CardTitle>
            <Badge variant={job.isTalentPool ? "secondary" : "default"}>
              {job.isTalentPool ? dict.jobBoard.talentPools : dict.jobBoard.activeVacancies}
            </Badge>
          </div>
          <div className="flex gap-2 text-sm text-muted-foreground">
            <span>
              {locale === "ne" ? job.department?.name_ne : job.department?.name_en}
            </span>
            <span>&middot;</span>
            <span>{job.level}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold">{dict.jobBoard.description}</h3>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">
              {locale === "ne" ? job.description_ne : job.description_en}
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold">{dict.jobBoard.requirements}</h3>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">
              {locale === "ne" ? job.requirements_ne : job.requirements_en}
            </p>
          </div>
          <Link href={`/${locale}/jobs/${slug}/apply`}>
            <Button size="lg" className="mt-4">
              {dict.jobBoard.applyNow}
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
