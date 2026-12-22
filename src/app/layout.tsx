import type { Metadata } from "next";
import { Poppins, Outfit } from "next/font/google";
import "./globals.css";

// One family for both display and body — matches the indigo/Poppins
// direction (section 11, rewritten). Two CSS vars still point at it so
// every existing font-display/font-body utility keeps working unchanged.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Wordmark only — the "Schultask" logotype, not general headings.
const logoFont = Outfit({
  variable: "--font-logo",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Schultask",
  description: "Corporate learning & development platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${logoFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved theme (see components/theme-toggle.tsx —
            THEME_STORAGE_KEY, kept in sync with the key literal here) to
            <html> before first paint, so there's no flash of the wrong
            theme while React hydrates. Must stay a plain inline script:
            anything that waits for React/useEffect runs after paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem("schultask:theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-body">
        {children}
      </body>
    </html>
  );
}
