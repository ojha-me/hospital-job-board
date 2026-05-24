"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import { getAllJobs, createJob, updateJob, deleteJob } from "@/lib/actions/jobs";
import { getDepartments } from "@/lib/actions/departments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/use-toast";
import { JOB_LEVELS, JOB_STATUSES } from "@/lib/constants";
import type { Dictionary } from "@/dictionaries/en";
import type { JobInput } from "@/lib/validations";
import type { Prisma } from "@prisma/client";

type JobWithDepartment = Prisma.JobGetPayload<{ include: { department: true } }>;
type Department = Prisma.DepartmentGetPayload<Record<string, never>>;

type JobFormState = JobInput & { closesAt?: string };

export default function JobsAdminPage() {
  const { locale } = useParams<{ locale: string }>();
  const { toast } = useToast();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [jobs, setJobs] = useState<JobWithDepartment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormState>({
    title_en: "",
    title_ne: "",
    description_en: "",
    description_ne: "",
    requirements_en: "",
    requirements_ne: "",
    level: "MID",
    departmentId: "",
    isTalentPool: false,
    status: "DRAFT",
    closesAt: "",
  });
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    async function load() {
      const [d, j, deps] = await Promise.all([
        import(`@/dictionaries/${locale}`).then((m) => m[locale as "en" | "ne"]),
        getAllJobs(),
        getDepartments(),
      ]);
      setDict(d as Dictionary);
      setJobs((j.data || []) as JobWithDepartment[]);
      setDepartments((deps.data || []) as Department[]);
      setLoading(false);
    }
    load();
  }, [locale]);

  function resetForm() {
    setForm({
      title_en: "",
      title_ne: "",
      description_en: "",
      description_ne: "",
      requirements_en: "",
      requirements_ne: "",
      level: "MID",
      departmentId: departments[0]?.id || "",
      isTalentPool: false,
      status: "DRAFT",
      closesAt: "",
    });
    setEditingId(null);
  }

  function onEdit(job: JobWithDepartment) {
    setEditingId(job.id);
    setForm({
      title_en: job.title_en,
      title_ne: job.title_ne,
      description_en: job.description_en,
      description_ne: job.description_ne,
      requirements_en: job.requirements_en,
      requirements_ne: job.requirements_ne,
      level: job.level,
      departmentId: job.departmentId,
      isTalentPool: job.isTalentPool,
      status: job.status,
      closesAt: job.closesAt ? new Date(job.closesAt).toISOString().split("T")[0] : "",
    });
    setOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const input: JobInput = {
        ...form,
        closesAt: form.closesAt || null,
      };
      const action = editingId ? updateJob(editingId, input) : createJob(input);
      const result = await action;
      if (result.success) {
        setOpen(false);
        resetForm();
        const j = await getAllJobs();
        setJobs((j.data || []) as JobWithDepartment[]);
        toast({ variant: "success", title: dict!.common.saveSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.saveError });
      }
    });
  }

  function onDeleteConfirm() {
    if (!deleteId) return;
    startTransition(async () => {
      const result = await deleteJob(deleteId);
      setDeleteId(null);
      if (result.success) {
        const j = await getAllJobs();
        setJobs((j.data || []) as JobWithDepartment[]);
        toast({ variant: "success", title: dict!.common.deleteSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.deleteError });
      }
    });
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
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{dict.admin.jobs}</h1>
        <Button onClick={() => { resetForm(); setOpen(true); }}>{dict.admin.create}</Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.admin.title_en}</TableHead>
                <TableHead>{dict.admin.department}</TableHead>
                <TableHead>{dict.admin.level}</TableHead>
                <TableHead>{dict.admin.status}</TableHead>
                <TableHead>{dict.admin.closesAt}</TableHead>
                <TableHead>{dict.admin.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {dict.admin.noData}
                  </TableCell>
                </TableRow>
              )}
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <div className="font-medium">{job.title_en}</div>
                    <div className="text-xs text-muted-foreground">{job.title_ne}</div>
                  </TableCell>
                  <TableCell>
                    {locale === "ne" ? job.department?.name_ne : job.department?.name_en}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {dict.admin.levels[job.level as keyof typeof dict.admin.levels] ?? job.level}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={job.isTalentPool ? "secondary" : "default"}>
                      {job.isTalentPool ? dict.admin.isTalentPool : dict.admin.activeVacancy}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {job.closesAt
                      ? new Date(job.closesAt).toLocaleDateString()
                      : dict.admin.noDeadline}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => onEdit(job)}>
                        {dict.admin.edit}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteId(job.id)}
                        disabled={isPending}
                      >
                        {dict.admin.delete}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? dict.admin.edit : dict.admin.create} {dict.admin.jobs}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>{dict.admin.title_en}</Label>
                <Input value={form.title_en} onChange={(e) => setForm((f) => ({ ...f, title_en: e.target.value }))} required />
              </div>
              <div>
                <Label>{dict.admin.title_ne}</Label>
                <Input value={form.title_ne} onChange={(e) => setForm((f) => ({ ...f, title_ne: e.target.value }))} required />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>{dict.admin.description_en}</Label>
                <Textarea rows={3} value={form.description_en} onChange={(e) => setForm((f) => ({ ...f, description_en: e.target.value }))} required />
              </div>
              <div>
                <Label>{dict.admin.description_ne}</Label>
                <Textarea rows={3} value={form.description_ne} onChange={(e) => setForm((f) => ({ ...f, description_ne: e.target.value }))} required />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>{dict.admin.requirements_en}</Label>
                <Textarea rows={3} value={form.requirements_en} onChange={(e) => setForm((f) => ({ ...f, requirements_en: e.target.value }))} required />
              </div>
              <div>
                <Label>{dict.admin.requirements_ne}</Label>
                <Textarea rows={3} value={form.requirements_ne} onChange={(e) => setForm((f) => ({ ...f, requirements_ne: e.target.value }))} required />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label>{dict.admin.department}</Label>
                <Select value={form.departmentId} onValueChange={(v) => setForm((f) => ({ ...f, departmentId: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {departments.map((dep) => (
                      <SelectItem key={dep.id} value={dep.id}>
                        {locale === "ne" ? dep.name_ne : dep.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{dict.admin.level}</Label>
                <Select value={form.level} onValueChange={(v: string) => setForm((f) => ({ ...f, level: v as JobFormState["level"] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {JOB_LEVELS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {dict.admin.levels[l]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{dict.admin.status}</Label>
                <Select value={form.status} onValueChange={(v: string) => setForm((f) => ({ ...f, status: v as JobFormState["status"] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {JOB_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {dict.admin.jobStatuses[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{dict.admin.closesAt}</Label>
                <Input
                  type="date"
                  value={form.closesAt || ""}
                  onChange={(e) => setForm((f) => ({ ...f, closesAt: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isTalentPool"
                checked={form.isTalentPool}
                onChange={(e) => setForm((f) => ({ ...f, isTalentPool: e.target.checked }))}
                className="h-4 w-4"
              />
              <Label htmlFor="isTalentPool" className="mb-0">{dict.admin.isTalentPool}</Label>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
                {dict.admin.cancel}
              </Button>
              <Button type="submit" disabled={isPending}>{dict.admin.save}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={dict.admin.confirmDeleteTitle}
        description={dict.admin.confirmDeleteDesc}
        confirmLabel={dict.admin.delete}
        cancelLabel={dict.admin.cancel}
        onConfirm={onDeleteConfirm}
        isPending={isPending}
      />
    </div>
  );
}
