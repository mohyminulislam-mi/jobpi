import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminHeader } from "@/components/dashboard/adminUi";
import ImportArticles from "@/components/dashboard/ImportArticles";

export const metadata = {
  title: "Import Articles",
};

// Excel → draft articles. Super Admin only (checked by the API).
export default function ImportArticlesPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/blogs"
        className="inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to blogs
      </Link>

      <AdminHeader crumb="Content › Blog & Pages › Import" title="Import Articles" />

      <ImportArticles />
    </div>
  );
}
