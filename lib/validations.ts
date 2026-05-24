import { z } from "zod";
import { MAX_FILE_SIZE, ACCEPTED_FILE_TYPES } from "@/lib/constants";

export const departmentSchema = z.object({
  name_en: z.string().min(1, "Required"),
  name_ne: z.string().min(1, "Required"),
  description_en: z.string().optional(),
  description_ne: z.string().optional(),
});

export const jobSchema = z.object({
  title_en: z.string().min(1, "Required"),
  title_ne: z.string().min(1, "Required"),
  description_en: z.string().min(1, "Required"),
  description_ne: z.string().min(1, "Required"),
  requirements_en: z.string().min(1, "Required"),
  requirements_ne: z.string().min(1, "Required"),
  level: z.enum(["JUNIOR", "MID", "SENIOR", "LEAD"]),
  departmentId: z.string().min(1, "Required"),
  isTalentPool: z.boolean().default(false),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  closesAt: z.string().optional().nullable(),
});

// Used as the react-hook-form resolver — no cv field (file is handled in state)
export const applicationFormSchema = z.object({
  applicantName: z.string().min(1, "Required"),
  applicantEmail: z.string().email("Invalid email"),
  applicantPhone: z.string().min(1, "Required"),
  coverLetter: z.string().optional(),

  // Identity
  dob: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  citizenshipNumber: z.string().optional(),
  citizenshipIssuedDate: z.string().optional(),
  citizenshipIssuedOffice: z.string().optional(),

  // Permanent Address
  permanentProvince: z.string().optional(),
  permanentDistrict: z.string().optional(),
  permanentMunicipality: z.string().optional(),
  permanentWard: z.string().optional(),
  permanentStreet: z.string().optional(),

  // Temporary Address
  sameAsPermanent: z.boolean().default(false),
  temporaryProvince: z.string().optional(),
  temporaryDistrict: z.string().optional(),
  temporaryMunicipality: z.string().optional(),
  temporaryWard: z.string().optional(),
  temporaryStreet: z.string().optional(),

  // Professional
  languages: z.string().optional(),
  salaryExpectation: z.string().optional(),
  education: z.string().optional(),
  experienceYears: z.string().optional(),
});

export type DepartmentInput = z.infer<typeof departmentSchema>;
export type JobInput = z.infer<typeof jobSchema>;
export type ApplicationFormInput = z.infer<typeof applicationFormSchema>;
