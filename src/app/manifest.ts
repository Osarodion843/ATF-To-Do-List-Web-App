import type { MetadataRoute } from "next";

/** Lets the app be added to a home screen, which iPhones need for notifications. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "To-Do",
    short_name: "To-Do",
    description: "Simple, private to-do lists.",
    start_url: "/lists",
    scope: "/",
    display: "standalone",
    background_color: "#f7f7f8",
    theme_color: "#4338ca",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
