import { Mail, Phone } from "lucide-react";
import { GithubIcon, LeetcodeIcon, LinkedinIcon } from "@/components/ui/icons";
import type { ContactChannelIcon } from "@/types";

export interface ChannelIconProps {
  icon: ContactChannelIcon;
  size?: number;
  className?: string;
}

/**
 * Maps a ContactChannel icon key to its accessible inline icon component.
 */
export function ChannelIcon({ icon, size = 18, className }: ChannelIconProps) {
  switch (icon) {
    case "email":
      return <Mail width={size} height={size} className={className} aria-hidden="true" />;
    case "phone":
      return <Phone width={size} height={size} className={className} aria-hidden="true" />;
    case "github":
      return <GithubIcon size={size} className={className} />;
    case "linkedin":
      return <LinkedinIcon size={size} className={className} />;
    case "leetcode":
      return <LeetcodeIcon size={size} className={className} />;
  }
}
