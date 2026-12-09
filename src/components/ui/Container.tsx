import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ContainerElement = "div" | "section" | "header" | "footer" | "nav" | "article";

export interface ContainerProps {
  as?: ContainerElement;
  className?: string;
  children: ReactNode;
}

/**
 * Responsive horizontal container respecting notched-device safe-area insets.
 */
export function Container({ as: Component = "div", className, children }: ContainerProps) {
  return (
    <Component
      className={cn("container-safe mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}
    >
      {children}
    </Component>
  );
}
