import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Howdowo | Diagnostic & Parts",
  description:
    "Troubleshoot appliance issues, follow repair guidance, and browse available parts with HoDoWo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="bg-surface font-body-md text-on-surface">{children}</body>
    </html>
  );
}
