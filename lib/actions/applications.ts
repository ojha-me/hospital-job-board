"use server";

import { prisma } from "@/lib/prisma";
import { applicationFormSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";
import { writeFile, mkdir, unlink } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { MAX_FILE_SIZE, ACCEPTED_FILE_TYPES, FILE_MAGIC_BYTES } from "@/lib/constants";
import { ApplicationStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";

async function validateFileMagicBytes(file: File, declaredType: string): Promise<boolean> {
  const expectedBytes = FILE_MAGIC_BYTES[declaredType];
  if (!expectedBytes) return false;
  const buffer = await file.slice(0, 4).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return expectedBytes.every((b, i) => bytes[i] === b);
}

interface GetApplicationsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  jobId?: string;
}

export async function getApplications(params?: GetApplicationsParams) {
  try {
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where: Prisma.ApplicationWhereInput = {};
    if (params?.jobId) where.jobId = params.jobId;
    if (params?.search) {
      where.OR = [
        { applicantName: { contains: params.search, mode: "insensitive" } },
        { applicantEmail: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [total, applications] = await prisma.$transaction([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        include: { job: true },
        orderBy: { createdAt: "desc" },
        take: pageSize,
        skip,
      }),
    ]);

    return {
      success: true,
      data: applications,
      meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    };
  } catch (error) {
    console.error("getApplications error:", error);
    return { success: false, error: "Failed to fetch applications" };
  }
}

export async function getApplicationsByJobId(jobId: string) {
  try {
    const applications = await prisma.application.findMany({
      where: { jobId },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: applications };
  } catch (error) {
    console.error("getApplicationsByJobId error:", error);
    return { success: false, error: "Failed to fetch applications" };
  }
}

export async function createApplication(jobId: string, formData: FormData) {
  try {
    // Extract and validate form fields first (before any file I/O)
    const raw = {
      applicantName: formData.get("applicantName") as string,
      applicantEmail: formData.get("applicantEmail") as string,
      applicantPhone: formData.get("applicantPhone") as string,
      coverLetter: (formData.get("coverLetter") as string) || undefined,
      dob: (formData.get("dob") as string) || undefined,
      gender: (formData.get("gender") as string) || undefined,
      citizenshipNumber: (formData.get("citizenshipNumber") as string) || undefined,
      citizenshipIssuedDate: (formData.get("citizenshipIssuedDate") as string) || undefined,
      citizenshipIssuedOffice: (formData.get("citizenshipIssuedOffice") as string) || undefined,
      permanentProvince: (formData.get("permanentProvince") as string) || undefined,
      permanentDistrict: (formData.get("permanentDistrict") as string) || undefined,
      permanentMunicipality: (formData.get("permanentMunicipality") as string) || undefined,
      permanentWard: (formData.get("permanentWard") as string) || undefined,
      permanentStreet: (formData.get("permanentStreet") as string) || undefined,
      sameAsPermanent: formData.get("sameAsPermanent") === "true",
      temporaryProvince: (formData.get("temporaryProvince") as string) || undefined,
      temporaryDistrict: (formData.get("temporaryDistrict") as string) || undefined,
      temporaryMunicipality: (formData.get("temporaryMunicipality") as string) || undefined,
      temporaryWard: (formData.get("temporaryWard") as string) || undefined,
      temporaryStreet: (formData.get("temporaryStreet") as string) || undefined,
      languages: (formData.get("languages") as string) || undefined,
      salaryExpectation: (formData.get("salaryExpectation") as string) || undefined,
      education: (formData.get("education") as string) || undefined,
      experienceYears: (formData.get("experienceYears") as string) || undefined,
    };

    const parsed = applicationFormSchema.parse(raw);

    // Validate and write file only after form fields pass validation
    const file = formData.get("cv");
    let cvUrl: string | null = null;
    let writtenFilePath: string | null = null;

    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_SIZE) {
        return { success: false, error: "File size must not exceed 5MB." };
      }
      if (!(ACCEPTED_FILE_TYPES as readonly string[]).includes(file.type)) {
        return { success: false, error: "Only PDF and DOCX files are allowed." };
      }
      const validMagic = await validateFileMagicBytes(file, file.type);
      if (!validMagic) {
        return { success: false, error: "Invalid file content. Only PDF and DOCX files are allowed." };
      }

      const ext = file.name.toLowerCase().endsWith(".pdf") ? ".pdf" : ".docx";
      const filename = `${randomUUID()}${ext}`;
      const uploadsDir = join(process.cwd(), "public", "uploads");
      await mkdir(uploadsDir, { recursive: true });
      const filepath = join(uploadsDir, filename);

      try {
        await writeFile(filepath, Buffer.from(await file.arrayBuffer()));
        cvUrl = `/uploads/${filename}`;
        writtenFilePath = filepath;
      } catch (fileError) {
        console.error("File write error:", fileError);
        return { success: false, error: "Failed to save CV. Please try again." };
      }
    }

    try {
      const application = await prisma.application.create({
        data: {
          jobId,
          applicantName: parsed.applicantName,
          applicantEmail: parsed.applicantEmail,
          applicantPhone: parsed.applicantPhone,
          coverLetter: parsed.coverLetter || null,
          cvUrl,

          dob: parsed.dob ? new Date(parsed.dob) : null,
          gender: parsed.gender || null,
          citizenshipNumber: parsed.citizenshipNumber || null,
          citizenshipIssuedDate: parsed.citizenshipIssuedDate || null,
          citizenshipIssuedOffice: parsed.citizenshipIssuedOffice || null,

          permanentProvince: parsed.permanentProvince || null,
          permanentDistrict: parsed.permanentDistrict || null,
          permanentMunicipality: parsed.permanentMunicipality || null,
          permanentWard: parsed.permanentWard || null,
          permanentStreet: parsed.permanentStreet || null,

          sameAsPermanent: parsed.sameAsPermanent,
          temporaryProvince: parsed.temporaryProvince || null,
          temporaryDistrict: parsed.temporaryDistrict || null,
          temporaryMunicipality: parsed.temporaryMunicipality || null,
          temporaryWard: parsed.temporaryWard || null,
          temporaryStreet: parsed.temporaryStreet || null,

          languages: parsed.languages || null,
          salaryExpectation: parsed.salaryExpectation || null,
          education: parsed.education || null,
          experienceYears: parsed.experienceYears || null,
        },
      });

      revalidatePath("/[locale]/admin/applications");
      return { success: true, data: application };
    } catch (dbError) {
      // DB failed — clean up the orphaned file if one was written
      if (writtenFilePath) {
        unlink(writtenFilePath).catch(() => {});
      }
      if (dbError instanceof Prisma.PrismaClientKnownRequestError && dbError.code === "P2002") {
        return { success: false, error: "duplicate" };
      }
      throw dbError;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "duplicate" };
    }
    console.error("createApplication error:", error);
    return { success: false, error: "Failed to submit application. Please try again." };
  }
}

export async function updateApplicationStatus(id: string, status: ApplicationStatus) {
  try {
    const application = await prisma.application.update({
      where: { id },
      data: { status },
    });
    revalidatePath("/[locale]/admin/applications");
    return { success: true, data: application };
  } catch (error) {
    console.error("updateApplicationStatus error:", error);
    return { success: false, error: "Failed to update application status" };
  }
}

export async function bulkUpdateApplicationStatus(ids: string[], status: ApplicationStatus) {
  try {
    await prisma.application.updateMany({
      where: { id: { in: ids } },
      data: { status },
    });
    revalidatePath("/[locale]/admin/applications");
    return { success: true };
  } catch (error) {
    console.error("bulkUpdateApplicationStatus error:", error);
    return { success: false, error: "Failed to bulk update statuses" };
  }
}
