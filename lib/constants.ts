export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const ACCEPTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ACCEPTED_FILE_EXTENSIONS = [".pdf", ".docx"] as const;

// Magic bytes for file type validation on the server
export const FILE_MAGIC_BYTES: Record<string, number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46], // %PDF
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [0x50, 0x4b, 0x03, 0x04], // PK.. (ZIP)
};

export const JOB_LEVELS = ["JUNIOR", "MID", "SENIOR", "LEAD"] as const;
export type JobLevel = (typeof JOB_LEVELS)[number];

export const JOB_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const APPLICATION_STATUSES = ["RECEIVED", "REVIEWING", "SHORTLISTED", "REJECTED"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];
