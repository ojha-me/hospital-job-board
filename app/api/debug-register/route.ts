import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.parse(body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) return NextResponse.json({ error: "email_exists" }, { status: 409 });
    const hashed = hashPassword(parsed.password);
    const user = await prisma.user.create({
      data: { name: parsed.name, email: parsed.email, password: hashed },
    });
    await prisma.user.delete({ where: { id: user.id } }); // cleanup test
    return NextResponse.json({ ok: true, userId: user.id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? String(e), stack: e?.stack }, { status: 500 });
  }
}
