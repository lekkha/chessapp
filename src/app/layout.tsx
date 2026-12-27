import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import { WORDING } from "@/shared/wording";
import "./tokens.css";
import "./styles.css";

export const metadata: Metadata = {
  title: WORDING.appName,
  description: WORDING.appDescription,
};

export const viewport: Viewport = {
  interactiveWidget: "resizes-content", // D8: keeps the message box above an on-screen keyboard
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
