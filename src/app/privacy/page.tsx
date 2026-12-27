import type { Metadata } from "next";
import { WORDING } from "@/shared/wording";
import { Logo } from "@/ui/shared/Logo";
import { TextLink } from "@/ui/shared/TextLink";
import { PRIVACY_NOTICE } from "./privacyNotice";

export const metadata: Metadata = { title: `${WORDING.privacyNotice} · ${WORDING.appName}` };

export default function PrivacyPage() {
  return (
    <main className="notice-page">
      <Logo />
      <TextLink href="/">{WORDING.backToChessmate}</TextLink>
      <h1 className="heading">{WORDING.privacyNotice}</h1>
      {PRIVACY_NOTICE.map(({ title, text }) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </main>
  );
}
