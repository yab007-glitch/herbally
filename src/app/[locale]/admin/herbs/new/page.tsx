import { notFound } from "next/navigation";
import { getAdminAccess } from "@/lib/auth/admin-guard";
import { createHerb } from "@/lib/actions/admin-herbs";
import { HerbForm } from "@/components/admin/herb-form";

export const metadata = {
  title: "Add New Herb",
};

export default async function NewHerbPage() {
  const access = await getAdminAccess();
  if (access.status !== "authorized") {
    notFound();
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Add New Herb</h1>
      <HerbForm action={createHerb} mode="create" />
    </div>
  );
}
