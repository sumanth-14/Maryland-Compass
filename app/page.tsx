import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { PAGE_DESCRIPTION, PAGE_TITLE } from "@/components/landing/copy";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
};

export default function Home() {
  return <LandingPage />;
}
