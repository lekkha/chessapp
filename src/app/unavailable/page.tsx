import { WORDING } from "@/shared/wording";
import { Logo } from "@/ui/shared/Logo";

/** Shown instead of the chat in countries we cannot serve. See src/proxy.ts. */
export default function UnavailablePage() {
  return (
    <main className="notice-page">
      <Logo />
      <h1 className="heading">{WORDING.notInCountry}</h1>
      <p>{WORDING.notInCountryReason}</p>
    </main>
  );
}
