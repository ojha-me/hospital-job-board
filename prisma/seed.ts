import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const departments = await prisma.department.createMany({
    skipDuplicates: true,
    data: [
      {
        slug: "emergency",
        name_en: "Emergency Medicine",
        name_ne: "आकस्मिक चिकित्सा",
        description_en: "Fast-paced emergency care department.",
        description_ne: "द्रुत गतिको आकस्मिक उपचार विभाग।",
      },
      {
        slug: "surgery",
        name_en: "General Surgery",
        name_ne: "सामान्य शल्यक्रिया",
        description_en: "Surgical services and operations.",
        description_ne: "शल्यक्रिया सेवाहरू र अपरेसनहरू।",
      },
      {
        slug: "pediatrics",
        name_en: "Pediatrics",
        name_ne: "बालरोग",
        description_en: "Medical care for infants and children.",
        description_ne: "शिशु र बालबालिकाको लागि चिकित्सा सेवा।",
      },
      {
        slug: "cardiology",
        name_en: "Cardiology",
        name_ne: "हृदयरोग",
        description_en: "Heart and cardiovascular care.",
        description_ne: "मुटु र हृदय सेवा।",
      },
    ],
  });

  const dept = await prisma.department.findFirst({ where: { slug: "emergency" } });

  if (dept) {
    await prisma.job.createMany({
      skipDuplicates: true,
      data: [
        {
          slug: "emergency-physician",
          title_en: "Emergency Physician",
          title_ne: "आकस्मिक चिकित्सक",
          description_en: "Provide urgent medical care in the emergency department.",
          description_ne: "आकस्मिक विभागमा तत्काल चिकित्सा सेवा प्रदान गर्नुहोस्।",
          requirements_en: "MD with emergency medicine residency.",
          requirements_ne: "आकस्मिक चिकित्सा निवासीसहित MD।",
          level: "SENIOR",
          isTalentPool: false,
          status: "ACTIVE",
          departmentId: dept.id,
        },
        {
          slug: "future-nurses",
          title_en: "Registered Nurse - Future Talent Pool",
          title_ne: "दर्ता नर्स - भविष्यको प्रतिभा पुल",
          description_en: "Join our future talent pipeline for nursing roles.",
          description_ne: "नर्सिङ भूमिकाको लागि हाम्रो भविष्यको प्रतिभा पाइपलाइनमा सामेल हुनुहोस्।",
          requirements_en: "BSc Nursing or equivalent.",
          requirements_ne: "BSc नर्सिङ वा समकक्ष।",
          level: "MID",
          isTalentPool: true,
          status: "ACTIVE",
          departmentId: dept.id,
        },
      ],
    });
  }

  console.log("Seed data created:", { departments });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
