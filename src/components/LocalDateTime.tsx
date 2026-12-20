"use client";

import { useId } from "react";
import { DUE_FORMAT, formatDue } from "@/lib/due-dates";
import { InlineScript } from "./InlineScript";

/**
 * A due date in the user's own time zone. The server only knows UTC, so on a
 * full page load an inline script rewrites the text before first paint; on
 * client-side navigation the component formats it in the browser directly.
 */
export function LocalDateTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  const id = useId();
  // Every interpolated value is JSON-encoded, so nothing can break out of the script.
  const script = `{var n=document.getElementById(${JSON.stringify(id)});if(n)n.textContent=new Date(${JSON.stringify(
    iso,
  )}).toLocaleString(undefined,${JSON.stringify(DUE_FORMAT)})}`;

  return (
    <>
      <time
        id={id}
        dateTime={iso}
        suppressHydrationWarning
        className={className}
      >
        {formatDue(iso)}
      </time>
      <InlineScript html={script} />
    </>
  );
}
