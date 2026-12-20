"use client";

/**
 * A script that runs during HTML parsing on a full page load, before first
 * paint. On the client it renders as inert text/plain, so React neither warns
 * nor re-runs it. Pattern from the Next.js "preventing flash" guide.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
