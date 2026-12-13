import { Brain, FileText, ShoppingBag, Smartphone, Video } from "lucide-react";
import type { ProjectIconKey } from "@/types";

/**
 * Renders the consistent Lucide icon for a project's domain key.
 */
export function renderProjectIcon(icon: ProjectIconKey, className = "h-5 w-5") {
  switch (icon) {
    case "file-text":
      return <FileText className={className} aria-hidden="true" />;
    case "smartphone":
      return <Smartphone className={className} aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "video":
      return <Video className={className} aria-hidden="true" />;
    case "brain":
      return <Brain className={className} aria-hidden="true" />;
  }
}
