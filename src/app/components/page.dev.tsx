import { ComponentPage } from "./ComponentPage";

/** For developers only. next.config.ts leaves pages that end in ".dev.tsx" out of the live app. */
export default function Page() {
  return <ComponentPage />;
}
