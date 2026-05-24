"use server";

import { prisma } from "@/lib/prisma";
import { departmentSchema, type DepartmentInput } from "@/lib/validations";
import { revalidatePath } from "next/cache";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export async function getDepartments() {
  try {
    const departments = await prisma.department.findMany({ orderBy: { createdAt: "desc" } });
    return { success: true, data: departments };
  } catch (error) {
    console.error("getDepartments error:", error);
    return { success: false, error: "Failed to fetch departments" };
  }
}

export async function getDepartmentById(id: string) {
  try {
    const department = await prisma.department.findUnique({ where: { id } });
    return { success: true, data: department };
  } catch (error) {
    console.error("getDepartmentById error:", error);
    return { success: false, error: "Failed to fetch department" };
  }
}

export async function createDepartment(input: DepartmentInput) {
  try {
    const parsed = departmentSchema.parse(input);
    const baseSlug = generateSlug(parsed.name_en);

    let slug = baseSlug;
    const existing = await prisma.department.findUnique({ where: { slug } });
    if (existing) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    const department = await prisma.department.create({ data: { ...parsed, slug } });
    revalidatePath("/[locale]/admin/departments");
    return { success: true, data: department };
  } catch (error) {
    console.error("createDepartment error:", error);
    return { success: false, error: "Failed to create department" };
  }
}

export async function updateDepartment(id: string, input: DepartmentInput) {
  try {
    const parsed = departmentSchema.parse(input);
    const baseSlug = generateSlug(parsed.name_en);

    let slug = baseSlug;
    const existing = await prisma.department.findFirst({
      where: { slug, NOT: { id } },
    });
    if (existing) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    const department = await prisma.department.update({ where: { id }, data: { ...parsed, slug } });
    revalidatePath("/[locale]/admin/departments");
    return { success: true, data: department };
  } catch (error) {
    console.error("updateDepartment error:", error);
    return { success: false, error: "Failed to update department" };
  }
}

export async function getDepartmentStats(id: string) {
  try {
    const [jobCount, applicationCount] = await prisma.$transaction([
      prisma.job.count({ where: { departmentId: id } }),
      prisma.application.count({ where: { job: { departmentId: id } } }),
    ]);
    return { success: true, data: { jobCount, applicationCount } };
  } catch (error) {
    console.error("getDepartmentStats error:", error);
    return { success: false, error: "Failed to fetch stats" };
  }
}

export async function deleteDepartment(id: string) {
  try {
    await prisma.department.delete({ where: { id } });
    revalidatePath("/[locale]/admin/departments");
    return { success: true };
  } catch (error) {
    console.error("deleteDepartment error:", error);
    return { success: false, error: "Failed to delete department" };
  }
}
