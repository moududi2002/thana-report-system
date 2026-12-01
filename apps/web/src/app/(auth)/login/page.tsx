// apps/web/src/app/(auth)/login/page.tsx
import type { Metadata } from "next";
import { LoginView } from "./login-view";

export const metadata: Metadata = { title: "লগইন" };

export default function LoginPage() {
  return <LoginView />;
}