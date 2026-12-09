import { createShareImageResponse } from "@/lib/ogImage";

export const alt = "Manthan Dhangar, AI & Full-Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createShareImageResponse();
}
