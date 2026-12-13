"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorScreen, primaryAction, secondaryAction } from "@/components/errors/ErrorScreen";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  // The resident sees only the friendly text; the real error goes to the server logs.
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorScreen
      title="Something went wrong on our end."
      message="Please try again. If it keeps happening, come back in a little while."
      actions={
        <>
          <button type="button" onClick={() => retry()} className={primaryAction}>
            Try again
          </button>
          <Link href="/" className={secondaryAction}>
            Go to the start page
          </Link>
        </>
      }
    />
  );
}
