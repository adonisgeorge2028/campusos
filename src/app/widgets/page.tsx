import type { Metadata } from "next";
import { WidgetsView } from "@/components/widgets/widgets-view";

export const metadata: Metadata = {
  title: "Widgets",
};

export default function WidgetsPage() {
  return <WidgetsView />;
}
