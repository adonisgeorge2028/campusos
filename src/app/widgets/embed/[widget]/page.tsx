import { notFound } from "next/navigation";
import { WidgetEmbed } from "@/components/widgets/widget-embed";
import type { WidgetKey } from "@/components/widgets/widgets-view";

const WIDGETS: WidgetKey[] = ["today", "focus", "week", "alerts"];

export function generateStaticParams() {
  return WIDGETS.map((widget) => ({ widget }));
}

export const dynamicParams = false;

export default async function WidgetEmbedPage({
  params,
}: {
  params: Promise<{ widget: string }>;
}) {
  const { widget } = await params;
  if (!WIDGETS.includes(widget as WidgetKey)) notFound();
  return <WidgetEmbed widget={widget as WidgetKey} />;
}
