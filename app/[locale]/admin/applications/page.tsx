"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import { getApplications, updateApplicationStatus } from "@/lib/actions/applications";
import { getAllJobs } from "@/lib/actions/jobs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { APPLICATION_STATUSES } from "@/lib/constants";
import type { Dictionary } from "@/dictionaries/en";
import type { ApplicationStatus } from "@prisma/client";

function formatAddress(parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(", ") || "—";
}

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  RECEIVED: "default",
  REVIEWING: "secondary",
  SHORTLISTED: "outline",
  REJECTED: "destructive",
};

export default function ApplicationsAdminPage() {
  const { locale } = useParams<{ locale: string }>();
  const { toast } = useToast();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [detailApp, setDetailApp] = useState<any>(null);

  useEffect(() => {
    async function load() {
      const [d, a, j] = await Promise.all([
        import(`@/dictionaries/${locale}`).then((m) => m[locale as "en" | "ne"]),
        getApplications(),
        getAllJobs(),
      ]);
      setDict(d as Dictionary);
      setApplications(a.data || []);
      setJobs(j.data || []);
      setLoading(false);
    }
    load();
  }, [locale]);

  const filteredApplications = selectedJobId
    ? applications.filter((app) => app.jobId === selectedJobId)
    : applications;

  async function onChangeStatus(id: string, status: string) {
    startTransition(async () => {
      const result = await updateApplicationStatus(id, status as ApplicationStatus);
      if (result.success) {
        const a = await getApplications();
        setApplications(a.data || []);
        toast({ variant: "success", title: dict!.common.saveSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.saveError });
      }
    });
  }

  if (!dict) return null;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{dict.admin.applications}</h1>
        <Select
          value={selectedJobId || "_all"}
          onValueChange={(v) => setSelectedJobId(v === "_all" ? "" : v)}
        >
          <SelectTrigger className="w-[280px]">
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
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.admin.applicantName}</TableHead>
                <TableHead>{dict.admin.applicantEmail}</TableHead>
                <TableHead>{dict.admin.applicantPhone}</TableHead>
                <TableHead>{dict.admin.status}</TableHead>
                <TableHead>{dict.admin.cvUrl}</TableHead>
                <TableHead>{dict.admin.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredApplications.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {dict.admin.noData}
                  </TableCell>
                </TableRow>
              )}
              {filteredApplications.map((app) => (
                <TableRow
                  key={app.id}
                  className="cursor-pointer"
                  onClick={() => setDetailApp(app)}
                >
                  <TableCell>{app.applicantName}</TableCell>
                  <TableCell>{app.applicantEmail}</TableCell>
                  <TableCell>{app.applicantPhone}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[app.status] ?? "outline"}>
                      {dict.admin.appStatuses[app.status as keyof typeof dict.admin.appStatuses] ?? app.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <a
                      href={app.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                      onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                      {dict.admin.downloadCV}
                    </a>
                  </TableCell>
                  <TableCell onClick={(e: React.MouseEvent) => e.stopPropagation()}>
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
