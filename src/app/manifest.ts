import type { MetadataRoute } from "next";

export const runtime = "edge";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "哈基米简历",
    short_name: "哈基米简历",
    description: "AI驱动的智能简历编辑器",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#FF69B4",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml"
      },
      {
        src: "/cat-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable"
      }
    ]
  };
}
