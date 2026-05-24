"use client";

import React, { useEffect, useState, useTransition, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  getApplications,
  updateApplicationStatus,
  bulkUpdateApplicationStatus,
} from "@/lib/actions/applications";
import { getAllJobs } from "@/lib/actions/jobs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { APPLICATION_STATUSES } from "@/lib/constants";
import type { Dictionary } from "@/dictionaries/en";
import type { ApplicationStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

type ApplicationWithJob = Prisma.ApplicationGetPayload<{ include: { job: true } }>;
type JobSummary = Prisma.JobGetPayload<Record<string, never>>;

function formatAddress(parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(", ") || "—";
}

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  RECEIVED: "default",
  REVIEWING: "secondary",
  SHORTLISTED: "outline",
  REJECTED: "destructive",
};

const PAGE_SIZE = 20;

export default function ApplicationsAdminPage() {
  const { locale } = useParams<{ locale: string }>();
  const { toast } = useToast();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [detailApp, setDetailApp] = useState<ApplicationWithJob | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<ApplicationStatus>("REVIEWING");

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const load = useCallback(async (p: number, s: string, jobId: string) => {
    setLoading(true);
    setSelectedIds(new Set());
    const [a, j] = await Promise.all([
      getApplications({ page: p, pageSize: PAGE_SIZE, search: s || undefined, jobId: jobId || undefined }),
      jobs.length === 0 ? getAllJobs() : Promise.resolve(null),
    ]);
    setApplications((a.data || []) as ApplicationWithJob[]);
    setTotal(a.meta?.total ?? 0);
    if (j) setJobs((j.data || []) as JobSummary[]);
    setLoading(false);
  }, [jobs.length]);

  useEffect(() => {
    import(`@/dictionaries/${locale}`).then((m) =>
      setDict(m[locale as "en" | "ne"] as Dictionary)
    );
  }, [locale]);

  useEffect(() => {
    load(page, search, selectedJobId);
  }, [page, search, selectedJobId]); // eslint-disable-line react-hooks/exhaustive-deps

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function onJobFilter(jobId: string) {
    setSelectedJobId(jobId === "_all" ? "" : jobId);
    setPage(1);
  }

  async function onChangeStatus(id: string, status: string) {
    startTransition(async () => {
      const result = await updateApplicationStatus(id, status as ApplicationStatus);
      if (result.success) {
        setApplications((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: status as ApplicationStatus } : a))
        );
        toast({ variant: "success", title: dict!.common.saveSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.saveError });
      }
    });
  }

  async function onBulkStatusChange() {
    if (selectedIds.size === 0) return;
    startTransition(async () => {
      const result = await bulkUpdateApplicationStatus(Array.from(selectedIds), bulkStatus);
      if (result.success) {
        setSelectedIds(new Set());
        await load(page, search, selectedJobId);
        toast({ variant: "success", title: dict!.common.saveSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.saveError });
      }
    });
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === applications.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(applications.map((a) => a.id)));
    }
  }

  function exportCsv() {
    const headers = [
      "Name", "Email", "Phone", "Job", "Status", "DOB", "Gender",
      "Citizenship No", "Education", "Experience", "Languages",
      "Salary Expectation", "Applied On",
    ];
    const rows = applications.map((app) => [
      app.applicantName,
      app.applicantEmail,
      app.applicantPhone,
      app.job?.title_en ?? "",
      app.status,
      app.dob ? new Date(app.dob).toLocaleDateString() : "",
      app.gender ?? "",
      app.citizenshipNumber ?? "",
      app.education ?? "",
      app.experienceYears ?? "",
      app.languages ?? "",
      app.salaryExpectation ?? "",
      new Date(app.createdAt).toLocaleDateString(),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `applications-page${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!dict) {
    return (
      <div>
        <Skeleton className="mb-4 h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{dict.admin.applications}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <form onSubmit={onSearch} className="flex gap-2">
            <Input
              placeholder={dict.admin.search}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-48"
            />
            <Button type="submit" variant="outline" size="sm">{dict.admin.search}</Button>
          </form>

          {/* Job filter */}
          <Select value={selectedJobId || "_all"} onValueChange={onJobFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder={dict.admin.jobs} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">{dict.jobBoard.all}</SelectItem>
              {jobs.map((job) => (
                <SelectItem key={job.id} value={job.id}>
                  {locale === "ne" ? job.title_ne : job.title_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* CSV export */}
          <Button variant="outline" size="sm" onClick={exportCsv}>
            {dict.admin.exportCsv}
          </Button>
        </div>
      </div>

      {/* Bulk status bar */}
      {selectedIds.size > 0 && (
        <div className="mb-3 flex items-center gap-3 rounded-md border bg-muted px-4 py-2">
          <span className="text-sm font-medium">
            {selectedIds.size} {dict.admin.selected}
          </span>
          <Select value={bulkStatus} onValueChange={(v) => setBulkStatus(v as ApplicationStatus)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {dict.admin.appStatuses[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={onBulkStatusChange} disabled={isPending}>
            {dict.admin.bulkStatus}
          </Button>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === applications.length && applications.length > 0}
                    onChange={toggleAll}
                    className="h-4 w-4"
                  />
                </TableHead>
                <TableHead>{dict.admin.applicantName}</TableHead>
                <TableHead>{dict.admin.applicantEmail}</TableHead>
                <TableHead>{dict.admin.applicantPhone}</TableHead>
                <TableHead>{dict.admin.status}</TableHead>
                <TableHead>{dict.admin.cvUrl}</TableHead>
                <TableHead>{dict.admin.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    {dict.admin.noData}
                  </TableCell>
                </TableRow>
              )}
              {applications.map((app) => (
                <TableRow
                  key={app.id}
                  className="cursor-pointer"
                  onClick={() => setDetailApp(app)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(app.id)}
                      onChange={() => toggleSelect(app.id)}
                      className="h-4 w-4"
                    />
                  </TableCell>
                  <TableCell>{app.applicantName}</TableCell>
                  <TableCell>{app.applicantEmail}</TableCell>
                  <TableCell>{app.applicantPhone}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[app.status] ?? "outline"}>
                      {dict.admin.appStatuses[app.status as keyof typeof dict.admin.appStatuses] ?? app.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {app.cvUrl ? (
                      <a
                        href={app.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {dict.admin.downloadCV}
                      </a>
                    ) : "—"}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={app.status}
                      onValueChange={(v) => onChangeStatus(app.id, v)}
                      disabled={isPending}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder={dict.admin.changeStatus} />
                      </SelectTrigger>
                      <SelectContent>
                        {APPLICATION_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {dict.admin.appStatuses[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {dict.common.showing} {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} {dict.common.of} {total}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
            >
              {dict.common.prev}
            </Button>
            <span>
              {dict.common.page} {page} {dict.common.of} {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
            >
              {dict.common.next}
            </Button>
          </div>
        </div>
      )}

      {/* Applicant Detail Dialog */}
      <Dialog open={!!detailApp} onOpenChange={() => setDetailApp(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dict.admin.applicantDetails}</DialogTitle>
          </DialogHeader>
          {detailApp && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.admin.applicantName}</p>
                  <p>{detailApp.applicantName}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.admin.applicantEmail}</p>
                  <p>{detailApp.applicantEmail}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.admin.applicantPhone}</p>
                  <p>{detailApp.applicantPhone}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.dob}</p>
                  <p>{detailApp.dob ? new Date(detailApp.dob).toLocaleDateString() : "—"}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.gender}</p>
                  <p>
                    {detailApp.gender
                      ? (dict.admin.genders[detailApp.gender as keyof typeof dict.admin.genders] ?? detailApp.gender)
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.citizenshipNumber}</p>
                  <p>{detailApp.citizenshipNumber || "—"}</p>
                </div>
              </div>

              <div>
                <p className="font-semibold text-muted-foreground mb-1">{dict.application.permanentAddress}</p>
                <p>
                  {formatAddress([
                    detailApp.permanentProvince,
                    detailApp.permanentDistrict,
                    detailApp.permanentMunicipality,
                    detailApp.permanentWard && `Ward ${detailApp.permanentWard}`,
                    detailApp.permanentStreet,
                  ])}
                </p>
              </div>

              {!detailApp.sameAsPermanent && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">{dict.application.temporaryAddress}</p>
                  <p>
                    {formatAddress([
                      detailApp.temporaryProvince,
                      detailApp.temporaryDistrict,
                      detailApp.temporaryMunicipality,
                      detailApp.temporaryWard && `Ward ${detailApp.temporaryWard}`,
                      detailApp.temporaryStreet,
                    ])}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.languages}</p>
                  <p>{detailApp.languages || "—"}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.salaryExpectation}</p>
                  <p>{detailApp.salaryExpectation || "—"}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.education}</p>
                  <p>{detailApp.education || "—"}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">{dict.application.experienceYears}</p>
                  <p>{detailApp.experienceYears || "—"}</p>
                </div>
              </div>

              {detailApp.coverLetter && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">{dict.admin.coverLetter}</p>
                  <p className="whitespace-pre-line rounded-md bg-muted p-3">{detailApp.coverLetter}</p>
                </div>
              )}

              {detailApp.cvUrl && (
                <div>
                  <a
                    href={detailApp.cvUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    {dict.admin.downloadCV}
                  </a>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
