"use client";

import { useEffect } from "react";
import { ErrorScreen, primaryAction, secondaryAction } from "@/components/errors/ErrorScreen";
import "./globals.css";

// Replaces the root layout when it fails, so it brings its own <html> and <body>.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <ErrorScreen
          title="Something went wrong on our end."
          message="Please try again. If it keeps happening, come back in a little while."
          actions={
            <>
              <button type="button" onClick={() => retry()} className={primaryAction}>
                Try again
              </button>
              {/* A full reload is intended here: the root layout has failed, so client navigation cannot be trusted. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className={secondaryAction}>
                Go to the start page
              </a>
            </>
          }
        />
      </body>
    </html>
  );
}
