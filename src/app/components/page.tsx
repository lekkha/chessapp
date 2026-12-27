import { notFound } from "next/navigation";
import { ComponentPage } from "./ComponentPage";

export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound(); // For developers only
  return <ComponentPage />;
}
