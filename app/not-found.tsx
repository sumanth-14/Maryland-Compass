import Link from "next/link";
import { ErrorScreen, primaryAction, secondaryAction } from "@/components/errors/ErrorScreen";

export default function NotFound() {
  return (
    <ErrorScreen
      title="We can't find that page."
      message="The link may be old or mistyped."
      actions={
        <>
          <Link href="/" className={secondaryAction}>
            Go to the start page
          </Link>
          <Link href="/chat" className={primaryAction}>
            Ask a question
          </Link>
        </>
      }
    />
  );
}
