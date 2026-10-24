import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Outfit, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { RealtimeProvider } from "@/context/RealtimeContext";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { MotionProvider } from "@/components/shared/MotionProvider";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
// latin-ext carries the ₦ sign, which every price and amount uses.
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Megatron's Workstation",
  description: "Your premium co-working hub — 24/7 solar power, Starlink internet, and a community of builders.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#f5f8f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${outfit.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-bg text-fg">
        <MotionProvider>
          <AuthProvider>
            <RealtimeProvider>
              <CartProvider>
                {children}
                <CartDrawer />
              </CartProvider>
            </RealtimeProvider>
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
