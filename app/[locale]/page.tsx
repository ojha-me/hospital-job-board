import Link from "next/link";
import { getDictionary } from "@/lib/dictionaries";
import { getJobs } from "@/lib/actions/jobs";
import { getDepartments } from "@/lib/actions/departments";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/i18n-config";

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  const [dict, jobsRes, depsRes] = await Promise.all([
    getDictionary(locale as Locale),
    getJobs(),
    getDepartments(),
  ]);

  const isNe = locale === "ne";
  const allJobs = jobsRes.data || [];
  const departments = depsRes.data || [];
  const activeJobs = allJobs.filter((j) => !j.isTalentPool);
  const talentPools = allJobs.filter((j) => j.isTalentPool);
  const recentJobs = activeJobs.slice(0, 6);

  const levelLabels: Record<string, string> = dict.admin.levels;

  return (
    <div className="flex flex-col">
      {/* Nepal-flag-inspired top accent strip */}
      <div className="h-1 bg-gradient-to-r from-red-700 via-blue-900 to-red-700" />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-950 to-blue-900 px-4 py-14 text-white">
        {/* Watermark circle — decorative */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-white/5" />

        <div className="relative mx-auto max-w-3xl text-center">
          {/* Bilingual institution name */}
          <div className="mb-1 inline-block rounded-sm bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-blue-200">
            {dict.home.heroTagline}
          </div>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {dict.brandName}
          </h1>
          <p className="mt-1 text-xl font-semibold text-blue-200">अस्पताल रोजगार बोर्ड</p>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-blue-100/80">
            {dict.home.heroDesc}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/jobs`}>
              <Button className="bg-white font-semibold text-blue-950 hover:bg-blue-50">
                {dict.home.viewVacancies}
              </Button>
            </Link>
            <Link href={`/${locale}/auth/register`}>
              <Button variant="outline" className="border-blue-400 text-white hover:bg-blue-800/60">
                {dict.home.createAccount}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <section className="border-b bg-white">
        <div className="mx-auto grid max-w-4xl grid-cols-3 divide-x">
          <div className="px-6 py-6 text-center">
            <p className="text-3xl font-bold text-blue-900">{activeJobs.length}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {dict.home.statsVacancies}
            </p>
          </div>
          <div className="px-6 py-6 text-center">
            <p className="text-3xl font-bold text-blue-900">{departments.length}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {dict.home.statsDepartments}
            </p>
          </div>
          <div className="px-6 py-6 text-center">
            <p className="text-3xl font-bold text-blue-900">{talentPools.length}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {dict.home.statsTalentPools}
            </p>
          </div>
        </div>
      </section>

      {/* ── Vacancy Notice Board ── */}
      <section className="bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-4xl">
          {/* Notice board frame — inspired by Nepali govt notice boards */}
          <div className="overflow-hidden rounded-sm border-2 border-blue-900 shadow-md">
            {/* Header */}
            <div className="flex items-start justify-between bg-blue-900 px-5 py-4 text-white">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  {isNe ? "सूचना / " : ""}{dict.home.noticeTitle}
                </h2>
                <p className="mt-0.5 text-xs text-blue-200">{dict.home.noticeSubtitle}</p>
              </div>
              <span className="mt-1 rounded bg-blue-800 px-2 py-0.5 text-xs text-blue-200">
                {new Date().getFullYear()}
              </span>
            </div>

            {/* Red separator — mirroring the Nepali flag stripe */}
            <div className="h-0.5 bg-red-700" />

            {/* Table */}
            {recentJobs.length === 0 ? (
              <div className="bg-white px-6 py-12 text-center text-sm text-muted-foreground">
                {dict.home.noVacancies}
              </div>
            ) : (
              <div className="overflow-x-auto bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-blue-100 bg-blue-50">
                      <th className="px-4 py-2.5 text-left font-semibold text-blue-900">
                        {dict.home.sn}
                      </th>
                      <th className="px-4 py-2.5 text-left font-semibold text-blue-900">
                        {dict.home.position}
                      </th>
                      <th className="hidden px-4 py-2.5 text-left font-semibold text-blue-900 sm:table-cell">
                        {dict.jobBoard.department}
                      </th>
                      <th className="hidden px-4 py-2.5 text-left font-semibold text-blue-900 md:table-cell">
                        {dict.admin.level}
                      </th>
                      <th className="px-4 py-2.5 text-left font-semibold text-blue-900">
                        {dict.home.deadline}
                      </th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {recentJobs.map((job, i) => (
                      <tr
                        key={job.id}
                        className={`border-b border-blue-50 transition-colors hover:bg-blue-50/60 ${
                          i % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                        }`}
                      >
                        <td className="px-4 py-3 text-muted-foreground">{i + 1}.</td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/${locale}/jobs/${job.slug}`}
                            className="font-medium text-blue-900 hover:underline"
                          >
                            {isNe ? job.title_ne : job.title_en}
                          </Link>
                        </td>
                        <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                          {isNe ? job.department?.name_ne : job.department?.name_en}
                        </td>
                        <td className="hidden px-4 py-3 md:table-cell">
                          <Badge variant="outline" className="text-xs">
                            {levelLabels[job.level] ?? job.level}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {job.closesAt
                            ? new Date(job.closesAt).toLocaleDateString(isNe ? "ne-NP" : "en-NP", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : dict.home.openDeadline}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/${locale}/jobs/${job.slug}/apply`}>
                            <Button
                              size="sm"
                              className="h-7 bg-red-700 px-3 text-xs text-white hover:bg-red-800"
                            >
                              {dict.jobBoard.applyNow}
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer row */}
            <div className="flex items-center justify-between border-t border-blue-100 bg-blue-50 px-5 py-3">
              <span className="text-xs text-muted-foreground">
                {dict.home.updatedOn}: {new Date().toLocaleDateString(isNe ? "ne-NP" : "en-NP")}
              </span>
              <Link
                href={`/${locale}/jobs`}
                className="text-sm font-semibold text-blue-900 hover:underline"
              >
                {dict.home.viewAll} &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Talent Pool Section ── */}
      {talentPools.length > 0 && (
        <section className="bg-blue-900 px-4 py-10 text-white">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold">{dict.home.talentTitle}</h2>
                <p className="mt-1.5 max-w-lg text-sm text-blue-200">{dict.home.talentDesc}</p>
              </div>
              <Link href={`/${locale}/jobs?isTalentPool=true`} className="shrink-0">
                <Button variant="outline" className="border-blue-400 text-white hover:bg-blue-800">
                  {dict.home.viewAllTalent}
                </Button>
              </Link>
            </div>

            {talentPools.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-3">
                {talentPools.slice(0, 4).map((job) => (
                  <Link key={job.id} href={`/${locale}/jobs/${job.slug}`}>
                    <div className="rounded border border-blue-600 bg-blue-800/60 px-4 py-2 text-sm hover:bg-blue-700/80 transition-colors">
                      {isNe ? job.title_ne : job.title_en}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Bottom accent strip ── */}
      <div className="h-1 bg-gradient-to-r from-red-700 via-blue-900 to-red-700" />
    </div>
  );
}
