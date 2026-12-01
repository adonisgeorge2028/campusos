import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminConsole } from "@/components/admin/admin-console";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private console",
  robots: { index: false, follow: false, nocache: true },
};

export default async function PrivateConsolePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const expected = process.env.ADMIN_URL_KEY?.trim();
  if (!expected || key !== expected) notFound();
  return <AdminConsole />;
}
