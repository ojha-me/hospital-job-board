"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function registerUser(data: { name: string; email: string; password: string }) {
  try {
    const parsed = registerSchema.parse(data);
    const normalizedEmail = parsed.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) return { success: false, error: "email_exists" };
    const hashed = hashPassword(parsed.password);
    await prisma.user.create({
      data: { name: parsed.name, email: normalizedEmail, password: hashed },
    });
    return { success: true };
  } catch (error) {
    console.error("registerUser error:", error);
    return { success: false, error: "Failed to register. Please try again." };
  }
}
