import Link from "next/link";
import type { ReactNode } from "react";
import { WORDING } from "@/shared/wording";

interface TextLinkProps {
  href: string;
  opensInNewTab?: boolean;
  children: ReactNode;
}

export function TextLink({ href, opensInNewTab = false, children }: TextLinkProps) {
  return (
    <Link
      className="text-link"
      href={href}
      prefetch={false}
      target={opensInNewTab ? "_blank" : undefined}
    >
      {children}
      {opensInNewTab && ` ${WORDING.opensInNewTab}`}
    </Link>
  );
}
