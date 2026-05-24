"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import {
  getDepartments,
  getDepartmentStats,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "@/lib/actions/departments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/use-toast";
import type { Dictionary } from "@/dictionaries/en";
import type { DepartmentInput } from "@/lib/validations";
import type { Prisma } from "@prisma/client";

type Department = Prisma.DepartmentGetPayload<Record<string, never>>;

export default function DepartmentsPage() {
  const { locale } = useParams<{ locale: string }>();
  const { toast } = useToast();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteStats, setDeleteStats] = useState<{ jobCount: number; applicationCount: number } | null>(null);
  const [form, setForm] = useState<DepartmentInput>({
    name_en: "",
    name_ne: "",
    description_en: "",
    description_ne: "",
  });
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    async function load() {
      const [d, deps] = await Promise.all([
        import(`@/dictionaries/${locale}`).then((m) => m[locale as "en" | "ne"]),
        getDepartments(),
      ]);
      setDict(d as Dictionary);
      setDepartments((deps.data || []) as Department[]);
      setLoading(false);
    }
    load();
  }, [locale]);

  function resetForm() {
    setForm({ name_en: "", name_ne: "", description_en: "", description_ne: "" });
    setEditingId(null);
  }

  function onEdit(dep: Department) {
    setEditingId(dep.id);
    setForm({
      name_en: dep.name_en,
      name_ne: dep.name_ne,
      description_en: dep.description_en || "",
      description_ne: dep.description_ne || "",
    });
    setOpen(true);
  }

  async function onDeleteClick(id: string) {
    setDeleteId(id);
    setDeleteStats(null);
    const stats = await getDepartmentStats(id);
    if (stats.success && stats.data) {
      setDeleteStats(stats.data);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const action = editingId ? updateDepartment(editingId, form) : createDepartment(form);
      const result = await action;
      if (result.success) {
        setOpen(false);
        resetForm();
        const deps = await getDepartments();
        setDepartments((deps.data || []) as Department[]);
        toast({ variant: "success", title: dict!.common.saveSuccess });
      } else {
        toast({ variant: "destructive", title: dict!.common.saveError });
      }
    });
  }

  function onDeleteConfirm() {
    if (!deleteId) return;
    startTransition(async () => {
      const result = await deleteDepartment(deleteId);
      setDeleteId(null);
      setDeleteStats(null);
      if (result.success) {
        const deps = await getDepartments();
        setDepartments((deps.data || []) as Department[]);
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

  const deleteDescription = deleteStats
    ? `${dict.admin.cascadeWarning} ${deleteStats.jobCount} ${dict.admin.jobCount} and ${deleteStats.applicationCount} ${dict.admin.applicationCount}. ${dict.admin.cascadeWarningEnd}`
    : dict.admin.confirmDeleteDesc;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{dict.admin.departments}</h1>
        <Button onClick={() => { resetForm(); setOpen(true); }}>{dict.admin.create}</Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.admin.name_en}</TableHead>
                <TableHead>{dict.admin.name_ne}</TableHead>
                <TableHead>{dict.admin.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    {dict.admin.noData}
                  </TableCell>
                </TableRow>
              )}
              {departments.map((dep) => (
                <TableRow key={dep.id}>
                  <TableCell>{dep.name_en}</TableCell>
                  <TableCell>{dep.name_ne}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => onEdit(dep)}>
                        {dict.admin.edit}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => onDeleteClick(dep.id)}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? dict.admin.edit : dict.admin.create} {dict.admin.departments}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label>{dict.admin.name_en}</Label>
              <Input value={form.name_en} onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))} required />
            </div>
            <div>
              <Label>{dict.admin.name_ne}</Label>
              <Input value={form.name_ne} onChange={(e) => setForm((f) => ({ ...f, name_ne: e.target.value }))} required />
            </div>
            <div>
              <Label>{dict.admin.description_en}</Label>
              <Textarea value={form.description_en} onChange={(e) => setForm((f) => ({ ...f, description_en: e.target.value }))} />
            </div>
            <div>
              <Label>{dict.admin.description_ne}</Label>
              <Textarea value={form.description_ne} onChange={(e) => setForm((f) => ({ ...f, description_ne: e.target.value }))} />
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
        onOpenChange={(open) => { if (!open) { setDeleteId(null); setDeleteStats(null); } }}
        title={dict.admin.confirmDeleteTitle}
        description={deleteDescription}
        confirmLabel={dict.admin.delete}
        cancelLabel={dict.admin.cancel}
        onConfirm={onDeleteConfirm}
        isPending={isPending}
      />
    </div>
  );
}
