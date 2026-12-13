import type { ReactNode } from "react";
import { EmergencyBar } from "@/components/chat/EmergencyBar";
import { SHORT_NOTICE } from "@/components/landing/copy";

export const primaryAction =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-maryland-red px-6 py-3 text-xl font-extrabold text-white";
export const secondaryAction =
  "inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-ink px-6 py-3 text-xl font-bold";

export function ErrorScreen({ title, message, actions }: { title: string; message: string; actions: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <div className="bg-ink px-4 py-3 text-center text-base font-bold text-white">{SHORT_NOTICE}</div>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
        <p className="mt-4 text-xl">{message}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">{actions}</div>
      </main>
      <EmergencyBar />
    </div>
  );
}
