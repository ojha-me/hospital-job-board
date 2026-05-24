"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getJobs } from "@/lib/actions/jobs";
import { getDepartments } from "@/lib/actions/departments";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { JOB_LEVELS } from "@/lib/constants";
import type { Dictionary } from "@/dictionaries/en";

export default function JobsPageWrapper() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8"><Skeleton className="h-64 w-full" /></div>}>
      <JobsPage />
    </Suspense>
  );
}

function JobsPage() {
  const { locale } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [filters, setFilters] = useState({
    departmentId: searchParams.get("departmentId") || "",
    level: searchParams.get("level") || "",
    isTalentPool: searchParams.get("isTalentPool") || "",
  });

  // Sync filter state into URL so locale switch preserves them
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.departmentId) params.set("departmentId", filters.departmentId);
    if (filters.level) params.set("level", filters.level);
    if (filters.isTalentPool) params.set("isTalentPool", filters.isTalentPool);
    const search = params.toString();
    router.replace(`/${locale}/jobs${search ? `?${search}` : ""}`, { scroll: false });
  }, [filters, locale, router]);

  useEffect(() => {
    async function load() {
      const [d, jobsRes, depsRes] = await Promise.all([
        import(`@/dictionaries/${locale}`).then((m) => m[locale as "en" | "ne"]),
        getJobs(filters),
        getDepartments(),
      ]);
      setDict(d as Dictionary);
      if (!jobsRes.success) {
        setFetchError(true);
      } else {
        setJobs(jobsRes.data || []);
      }
      setDepartments(depsRes.data || []);
      setLoading(false);
    }
    load();
  }, [locale, filters]);

  if (!dict) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Skeleton className="mb-4 h-10 w-64" />
        <Skeleton className="mb-6 h-6 w-96" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight">{dict.jobBoard.title}</h1>
      <p className="mt-2 text-muted-foreground">{dict.jobBoard.subtitle}</p>

      <div className="mt-6 flex flex-wrap gap-6">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">{dict.jobBoard.department}</label>
          <Select
            value={filters.departmentId || "_all"}
            onValueChange={(v) => setFilters((f) => ({ ...f, departmentId: v === "_all" ? "" : v }))}
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder={dict.jobBoard.filterByDepartment} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{dict.jobBoard.all}</SelectItem>
              {departments.map((dep) => (
                <SelectItem key={dep.id} value={dep.id}>
                  {locale === "ne" ? dep.name_ne : dep.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">{dict.jobBoard.level}</label>
          <Select
            value={filters.level || "_all"}
            onValueChange={(v) => setFilters((f) => ({ ...f, level: v === "_all" ? "" : v }))}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={dict.jobBoard.filterByLevel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{dict.jobBoard.all}</SelectItem>
              {JOB_LEVELS.map((l) => (
                <SelectItem key={l} value={l}>
                  {dict.admin.levels[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">{dict.jobBoard.filterByType}</label>
          <Select
            value={filters.isTalentPool || "_all"}
            onValueChange={(v) => setFilters((f) => ({ ...f, isTalentPool: v === "_all" ? "" : v }))}
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder={dict.jobBoard.filterByType} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{dict.jobBoard.all}</SelectItem>
              <SelectItem value="false">{dict.jobBoard.activeVacancies}</SelectItem>
              <SelectItem value="true">{dict.jobBoard.talentPools}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {fetchError && (
        <div className="mt-6 rounded-md bg-destructive/10 p-4 text-center text-sm text-destructive">
          {dict.common.error}
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))
          : jobs.map((job) => (
              <Card key={job.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{locale === "ne" ? job.title_ne : job.title_en}</CardTitle>
                    <Badge variant={job.isTalentPool ? "secondary" : "default"}>
                      {job.isTalentPool ? dict.jobBoard.talentPools : dict.jobBoard.activeVacancies}
                    </Badge>
                  </div>
                  <CardDescription>
                    {locale === "ne" ? job.department?.name_ne : job.department?.name_en} &middot; {dict.admin.levels[job.level as keyof typeof dict.admin.levels] ?? job.level}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {locale === "ne" ? job.description_ne : job.description_en}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/${locale}/jobs/${job.slug}`}>
                      <Button variant="outline" size="sm">
                        {dict.jobBoard.viewDetails}
                      </Button>
                    </Link>
                    <Link href={`/${locale}/jobs/${job.slug}/apply`}>
                      <Button size="sm">{dict.jobBoard.applyNow}</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
        {!loading && jobs.length === 0 && (
          <p className="col-span-full text-center text-muted-foreground">{dict.jobBoard.noJobs}</p>
        )}
      </div>
    </div>
  );
}
