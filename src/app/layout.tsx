import type { Metadata } from "next";
import "./globals.css";
import { getLanguage } from "./_lib/language-server";
import { getMessages } from "./_lib/messages";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLanguage();
  const messages = getMessages(lang);
  return { title: messages.metadata.title, description: messages.metadata.description };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLanguage();
  return (
    <html lang={lang}>
      <body className="bg-surface font-body-md text-on-surface">{children}</body>
    </html>
  );
}
