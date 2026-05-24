"use server";

import { prisma } from "@/lib/prisma";
import { jobSchema, type JobInput } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import { Prisma, JobStatus, JobLevel } from "@prisma/client";

interface JobFilters {
  departmentId?: string;
  level?: string;
  isTalentPool?: string;
}

export async function getJobs(filters?: JobFilters) {
  try {
    const where: Prisma.JobWhereInput = { status: "ACTIVE" };
    if (filters?.departmentId) where.departmentId = filters.departmentId;
    if (filters?.level) where.level = filters.level as JobLevel;
    if (filters?.isTalentPool !== undefined) where.isTalentPool = filters.isTalentPool === "true";

    const jobs = await prisma.job.findMany({
      where,
      include: { department: true },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: jobs };
  } catch (error) {
    console.error("getJobs error:", error);
    return { success: false, error: "Failed to fetch jobs" };
  }
}

export async function getAllJobs() {
  try {
    const jobs = await prisma.job.findMany({
      include: { department: true },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: jobs };
  } catch (error) {
    console.error("getAllJobs error:", error);
    return { success: false, error: "Failed to fetch jobs" };
  }
}

export async function getJobBySlug(slug: string) {
  try {
    const job = await prisma.job.findUnique({
      where: { slug },
      include: { department: true },
    });
    return { success: true, data: job };
  } catch (error) {
    console.error("getJobBySlug error:", error);
    return { success: false, error: "Failed to fetch job" };
  }
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export async function createJob(input: JobInput) {
  try {
    const parsed = jobSchema.parse(input);
    const baseSlug = generateSlug(parsed.title_en);

    // Ensure slug uniqueness
    let slug = baseSlug;
    const existing = await prisma.job.findUnique({ where: { slug } });
    if (existing) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    const { closesAt, ...rest } = parsed;
    const job = await prisma.job.create({
      data: { ...rest, slug, closesAt: closesAt ? new Date(closesAt) : null },
    });
    revalidatePath("/[locale]/admin/jobs");
    revalidatePath("/[locale]/jobs");
    return { success: true, data: job };
  } catch (error) {
    console.error("createJob error:", error);
    return { success: false, error: "Failed to create job" };
  }
}

export async function updateJob(id: string, input: JobInput) {
  try {
    const parsed = jobSchema.parse(input);
    const baseSlug = generateSlug(parsed.title_en);

    // Check if another job uses this slug
    let slug = baseSlug;
    const existing = await prisma.job.findFirst({
      where: { slug, NOT: { id } },
    });
    if (existing) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    const { closesAt, ...rest } = parsed;
    const job = await prisma.job.update({
      where: { id },
      data: { ...rest, slug, closesAt: closesAt ? new Date(closesAt) : null },
    });
    revalidatePath("/[locale]/admin/jobs");
    revalidatePath("/[locale]/jobs");
    return { success: true, data: job };
  } catch (error) {
    console.error("updateJob error:", error);
    return { success: false, error: "Failed to update job" };
  }
}

export async function deleteJob(id: string) {
  try {
    await prisma.job.delete({ where: { id } });
    revalidatePath("/[locale]/admin/jobs");
    revalidatePath("/[locale]/jobs");
    return { success: true };
  } catch (error) {
    console.error("deleteJob error:", error);
    return { success: false, error: "Failed to delete job" };
  }
}
