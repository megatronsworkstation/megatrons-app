import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/shared/CartDrawer";
import "./globals.css";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Megatron's Workstation",
  description: "Your premium co-working hub — 24/7 solar power, Starlink internet, and a community of builders.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-zinc-950 text-zinc-100">
        <AuthProvider>
          <RealtimeProvider>
            <CartProvider>
              {children}
              <CartDrawer />
            </CartProvider>
          </RealtimeProvider>
        </AuthProvider>

      </body>
    </html>
  );
}
