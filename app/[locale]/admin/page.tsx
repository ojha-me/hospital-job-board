import { getDictionary } from "@/lib/dictionaries";
import { getAllJobs } from "@/lib/actions/jobs";
import { getApplications } from "@/lib/actions/applications";
import { getDepartments } from "@/lib/actions/departments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboardPage({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const dict = await getDictionary(locale as import("@/i18n-config").Locale);
  const [jobsRes, appsRes, deptsRes] = await Promise.all([
    getAllJobs(),
    getApplications(),
    getDepartments(),
  ]);

  const stats = {
    jobs: jobsRes.data?.length || 0,
    applications: appsRes.meta?.total ?? appsRes.data?.length ?? 0,
    departments: deptsRes.data?.length || 0,
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{dict.admin.dashboard}</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">{dict.admin.departments}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.departments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">{dict.admin.jobs}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.jobs}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">{dict.admin.applications}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.applications}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
