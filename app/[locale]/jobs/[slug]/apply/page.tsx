"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getJobBySlug } from "@/lib/actions/jobs";
import { createApplication } from "@/lib/actions/applications";
import { applicationFormSchema, type ApplicationFormInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "next-auth/react";
import { provinces, districtsByProvince, municipalitiesByDistrict } from "@/lib/nepal-address";
import { MAX_FILE_SIZE, ACCEPTED_FILE_TYPES } from "@/lib/constants";
import type { Dictionary } from "@/dictionaries/en";

type Step = 1 | 2 | 3 | 4;

const STORAGE_KEY = (slug: string) => `apply-form-${slug}`;

export default function ApplyPage() {
  const { locale, slug } = useParams<{ locale: string; slug: string }>();
  const { data: session } = useSession();
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [job, setJob] = useState<any>(null);
  const [step, setStep] = useState<Step>(1);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    trigger,
    reset,
    formState: { errors },
  } = useForm<ApplicationFormInput>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: { sameAsPermanent: false },
  });

  const sameAsPermanent = useWatch({ control, name: "sameAsPermanent" });
  const permanentProvince = useWatch({ control, name: "permanentProvince" });
  const permanentDistrict = useWatch({ control, name: "permanentDistrict" });

  // Restore form + step from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY(slug));
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        reset(parsed);
        if (parsed._step && parsed._step >= 1 && parsed._step <= 4) {
          setStep(parsed._step as Step);
        }
      } catch {
        // ignore corrupt storage
      }
    }
  }, [slug, reset]);

  useEffect(() => {
    async function load() {
      const [d, j] = await Promise.all([
        import(`@/dictionaries/${locale}`).then((m) => m[locale as "en" | "ne"]),
        getJobBySlug(slug),
      ]);
      setDict(d as Dictionary);
      if (j.success && j.data) setJob(j.data);
    }
    load();
  }, [locale, slug]);

  // Pre-fill name/email from session if fields are empty after localStorage restore
  useEffect(() => {
    if (!session?.user) return;
    if (!getValues("applicantName") && session.user.name) {
      setValue("applicantName", session.user.name);
    }
    if (!getValues("applicantEmail") && session.user.email) {
      setValue("applicantEmail", session.user.email);
    }
  }, [session, getValues, setValue]);

  // Persist form + step to localStorage
  function persistForm(nextStep?: Step) {
    try {
      localStorage.setItem(STORAGE_KEY(slug), JSON.stringify({ ...getValues(), _step: nextStep ?? step }));
    } catch {
      // ignore storage errors
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFileError("");
    if (!file) { setCvFile(null); return; }
    if (file.size > MAX_FILE_SIZE) {
      setFileError(dict?.application.errors.fileSize || "File size must not exceed 5MB.");
      setCvFile(null); return;
    }
    if (!(ACCEPTED_FILE_TYPES as readonly string[]).includes(file.type)) {
      setFileError(dict?.application.errors.fileType || "Only PDF and DOCX files are allowed.");
      setCvFile(null); return;
    }
    setCvFile(file);
  }

  const stepFields: Record<Step, (keyof ApplicationFormInput)[]> = {
    1: ["applicantName", "applicantEmail", "applicantPhone"],
    2: ["dob", "gender", "citizenshipNumber", "citizenshipIssuedDate", "citizenshipIssuedOffice",
        "permanentProvince", "permanentDistrict", "permanentMunicipality", "permanentWard", "permanentStreet"],
    3: ["languages", "education", "experienceYears", "salaryExpectation", "coverLetter"],
    4: [],
  };

  async function goNext() {
    if (!dict) return;
    const valid = await trigger(stepFields[step]);
    if (valid) {
      const next = Math.min(step + 1, 4) as Step;
      persistForm(next);
      setStep(next);
    }
  }

  function goBack() {
    const prev = Math.max(step - 1, 1) as Step;
    persistForm(prev);
    setStep(prev);
  }

  async function onSubmit(data: ApplicationFormInput) {
    setServerError("");

    // Build FormData — the only way to pass a File to a Next.js Server Action
    const formData = new FormData();
    (Object.keys(data) as (keyof ApplicationFormInput)[]).forEach((key) => {
      const value = data[key];
      if (value !== undefined && value !== null && value !== "") {
        formData.append(key, String(value));
      }
    });
    if (cvFile) {
      formData.append("cv", cvFile);
    }

    startTransition(async () => {
      const result = await createApplication(job.id, formData);
      if (result.success) {
        localStorage.removeItem(STORAGE_KEY(slug));
        setSuccess(true);
      } else if (result.error === "duplicate") {
        setServerError(dict?.application.errors.duplicateApplication || "You have already applied for this position.");
      } else {
        setServerError(result.error || "Failed to submit application.");
      }
    });
  }

  if (!dict) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <Skeleton className="mb-4 h-6 w-32" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="mb-4 text-5xl">✓</div>
        <h1 className="text-2xl font-bold text-green-600">{dict.application.success}</h1>
        <Link href={`/${locale}/jobs`} className="mt-4 inline-block text-primary hover:underline">
          &larr; {dict.nav.jobs}
        </Link>
      </div>
    );
  }

  const isEn = locale === "en";
  const districts = permanentProvince ? (districtsByProvince[permanentProvince] || []) : [];
  const municipalities = permanentDistrict ? (municipalitiesByDistrict[permanentDistrict] || municipalitiesByDistrict["Other"]) : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-4">
        <Link href={`/${locale}/jobs/${slug}`} className="text-sm text-muted-foreground hover:text-foreground">
          &larr; {dict.jobBoard.viewDetails}
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{dict.application.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{isEn ? job?.title_en : job?.title_ne}</p>
        </CardHeader>
        <CardContent>
          {/* Step indicator */}
          <div className="mb-6 flex items-center justify-between">
            {[
              { num: 1, label: dict.application.steps.account },
              { num: 2, label: dict.application.steps.information },
              { num: 3, label: dict.application.steps.preference },
              { num: 4, label: dict.application.steps.preview },
            ].map((s, idx) => (
              <div key={s.num} className="flex flex-1 items-center">
                <div className="flex flex-col items-center">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                    step >= s.num ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    {step > s.num ? "✓" : s.num}
                  </div>
                  <span className="mt-1 hidden text-xs sm:block">{s.label}</span>
                </div>
                {idx < 3 && (
                  <div className={`mx-2 h-px flex-1 ${step > s.num ? "bg-primary" : "bg-muted"}`} />
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Step 1: Account */}
            {step === 1 && (
              <>
                <h3 className="text-lg font-semibold">{dict.application.steps.account}</h3>
                <div>
                  <Label htmlFor="applicantName">{dict.application.fullName} *</Label>
                  <Input id="applicantName" {...register("applicantName")} />
                  {errors.applicantName && <p className="mt-1 text-xs text-destructive">{errors.applicantName.message}</p>}
                </div>
                <div>
                  <Label htmlFor="applicantEmail">{dict.application.email} *</Label>
                  <Input id="applicantEmail" type="email" {...register("applicantEmail")} />
                  {errors.applicantEmail && <p className="mt-1 text-xs text-destructive">{errors.applicantEmail.message}</p>}
                </div>
                <div>
                  <Label htmlFor="applicantPhone">{dict.application.phone} *</Label>
                  <Input id="applicantPhone" {...register("applicantPhone")} />
                  {errors.applicantPhone && <p className="mt-1 text-xs text-destructive">{errors.applicantPhone.message}</p>}
                </div>
              </>
            )}

            {/* Step 2: Information */}
            {step === 2 && (
              <>
                <h3 className="text-lg font-semibold">{dict.application.steps.information}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>{dict.application.dob}</Label>
                    <Input type="date" {...register("dob")} />
                  </div>
                  <div>
                    <Label>{dict.application.gender}</Label>
                    <Select onValueChange={(v: any) => setValue("gender", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MALE">{dict.admin.genders.MALE}</SelectItem>
                        <SelectItem value="FEMALE">{dict.admin.genders.FEMALE}</SelectItem>
                        <SelectItem value="OTHER">{dict.admin.genders.OTHER}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label>{dict.application.citizenshipNumber}</Label>
                    <Input {...register("citizenshipNumber")} />
                  </div>
                  <div>
                    <Label>{dict.application.citizenshipIssuedDate}</Label>
                    <Input type="date" {...register("citizenshipIssuedDate")} />
                  </div>
                  <div>
                    <Label>{dict.application.citizenshipIssuedOffice}</Label>
                    <Input {...register("citizenshipIssuedOffice")} />
                  </div>
                </div>

                <div className="rounded-md border p-4">
                  <h4 className="mb-3 font-medium">{dict.application.permanentAddress}</h4>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label>{dict.application.province} *</Label>
                      <Select onValueChange={(v) => {
                        setValue("permanentProvince", v);
                        setValue("permanentDistrict", "");
                        setValue("permanentMunicipality", "");
                      }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {provinces.map((p) => (
                            <SelectItem key={p.en} value={p.en}>{isEn ? p.en : p.ne}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>{dict.application.district} *</Label>
                      <Select onValueChange={(v) => {
                        setValue("permanentDistrict", v);
                        setValue("permanentMunicipality", "");
                      }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {districts.map((d) => (
                            <SelectItem key={d.en} value={d.en}>{isEn ? d.en : d.ne}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>{dict.application.municipality}</Label>
                      <Select onValueChange={(v) => setValue("permanentMunicipality", v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {municipalities.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>{dict.application.ward}</Label>
                      <Input {...register("permanentWard")} />
                    </div>
                  </div>
                  <div className="mt-3">
                    <Label>{dict.application.streetAddress}</Label>
                    <Input {...register("permanentStreet")} />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input type="checkbox" id="sameAsPermanent" {...register("sameAsPermanent")} className="h-4 w-4" />
                  <Label htmlFor="sameAsPermanent" className="mb-0">{dict.application.sameAsPermanent}</Label>
                </div>

                {!sameAsPermanent && (
                  <div className="rounded-md border p-4">
                    <h4 className="mb-3 font-medium">{dict.application.temporaryAddress}</h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div><Label>{dict.application.province}</Label><Input {...register("temporaryProvince")} /></div>
                      <div><Label>{dict.application.district}</Label><Input {...register("temporaryDistrict")} /></div>
                      <div><Label>{dict.application.municipality}</Label><Input {...register("temporaryMunicipality")} /></div>
                      <div><Label>{dict.application.ward}</Label><Input {...register("temporaryWard")} /></div>
                    </div>
                    <div className="mt-3">
                      <Label>{dict.application.streetAddress}</Label>
                      <Input {...register("temporaryStreet")} />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Step 3: Preference */}
            {step === 3 && (
              <>
                <h3 className="text-lg font-semibold">{dict.application.steps.preference}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>{dict.application.languages}</Label>
                    <Input {...register("languages")} placeholder={isEn ? "e.g. Nepali, English, Hindi" : "उदाहरण: नेपाली, अंग्रेजी, हिन्दी"} />
                  </div>
                  <div>
                    <Label>{dict.application.salaryExpectation}</Label>
                    <Input {...register("salaryExpectation")} placeholder="Rs. 50,000" />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>{dict.application.education}</Label>
                    <Input {...register("education")} placeholder={isEn ? "e.g. MBBS, BSc Nursing" : "उदाहरण: एमबीबीएस, बीएस्सी नर्सिङ"} />
                  </div>
                  <div>
                    <Label>{dict.application.experienceYears}</Label>
                    <Input {...register("experienceYears")} placeholder={isEn ? "e.g. 3 years" : "उदाहरण: ३ वर्ष"} />
                  </div>
                </div>
                <div>
                  <Label>{dict.application.coverLetter}</Label>
                  <Textarea rows={4} {...register("coverLetter")} />
                </div>
              </>
            )}

            {/* Step 4: Preview + CV Upload */}
            {step === 4 && (
              <>
                <h3 className="text-lg font-semibold">{dict.application.steps.preview}</h3>
                <div className="space-y-3 rounded-md border p-4 text-sm">
                  <PreviewRow label={dict.application.fullName} value={getValues("applicantName")} />
                  <PreviewRow label={dict.application.email} value={getValues("applicantEmail")} />
                  <PreviewRow label={dict.application.phone} value={getValues("applicantPhone")} />
                  <PreviewRow label={dict.application.dob} value={getValues("dob")} />
                  <PreviewRow label={dict.application.gender} value={getValues("gender")} />
                  <PreviewRow label={dict.application.citizenshipNumber} value={getValues("citizenshipNumber")} />
                  <PreviewRow label={dict.application.citizenshipIssuedDate} value={getValues("citizenshipIssuedDate")} />
                  <PreviewRow label={dict.application.citizenshipIssuedOffice} value={getValues("citizenshipIssuedOffice")} />
                  <PreviewRow
                    label={dict.application.permanentAddress}
                    value={[
                      getValues("permanentProvince"),
                      getValues("permanentDistrict"),
                      getValues("permanentMunicipality"),
                      getValues("permanentWard"),
                      getValues("permanentStreet"),
                    ].filter(Boolean).join(", ")}
                  />
                  {!sameAsPermanent && (
                    <PreviewRow
                      label={dict.application.temporaryAddress}
                      value={[
                        getValues("temporaryProvince"),
                        getValues("temporaryDistrict"),
                        getValues("temporaryMunicipality"),
                        getValues("temporaryWard"),
                        getValues("temporaryStreet"),
                      ].filter(Boolean).join(", ")}
                    />
                  )}
                  <PreviewRow label={dict.application.languages} value={getValues("languages")} />
                  <PreviewRow label={dict.application.salaryExpectation} value={getValues("salaryExpectation")} />
                  <PreviewRow label={dict.application.education} value={getValues("education")} />
                  <PreviewRow label={dict.application.experienceYears} value={getValues("experienceYears")} />
                  <PreviewRow label={dict.application.coverLetter} value={getValues("coverLetter")} />
                </div>

                <div>
                  <Label htmlFor="cv">{dict.application.cvUpload}</Label>
                  <Input id="cv" type="file" accept=".pdf,.docx" onChange={onFileChange} className="cursor-pointer" />
                  <p className="mt-1 text-xs text-muted-foreground">{dict.application.cvHelp}</p>
                  {cvFile && <p className="mt-1 text-xs text-green-600">{cvFile.name}</p>}
                  {fileError && <p className="mt-1 text-xs text-destructive">{fileError}</p>}
                </div>
              </>
            )}

            {serverError && <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>}

            <div className="flex gap-3 pt-2">
              {step > 1 && (
                <Button type="button" variant="outline" onClick={goBack} className="flex-1">
                  {dict.application.steps.back}
                </Button>
              )}
              {step < 4 ? (
                <Button type="button" onClick={goNext} className="flex-1">
                  {dict.application.steps.continue}
                </Button>
              ) : (
                <Button type="submit" disabled={isPending} className="flex-1">
                  {isPending ? dict.application.submitting : dict.application.steps.apply}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-3 gap-2 border-b py-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="col-span-2 font-medium">{value}</span>
    </div>
  );
}
