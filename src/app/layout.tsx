import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";

export const metadata: Metadata = {
  title: "VidyaSathi — Capacity Connect | MoES & IMD",
  description:
    "SIH PS 26075 Digital Capacity Building and Learning Management Portal for Ministry of Earth Sciences & India Meteorological Department.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: Locale = cookieLocale === "hi" ? "hi" : "en";
  const user = await getCurrentUser();

  return (
    <html lang={initialLocale}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <LanguageProvider initialLocale={initialLocale}>
          <PortalHeader
            user={
              user
                ? {
                    id: user.id,
                    name: user.name,
                    nameHi: user.nameHi,
                    email: user.email,
                    role: user.role,
                    approvalStatus: user.approvalStatus,
                    department: user.department,
                    cadre: user.cadre,
                  }
                : null
            }
          />
          <main className="flex-1">{children}</main>
          <PortalFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
