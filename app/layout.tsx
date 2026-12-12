import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HPS - Home Premier Service",
  description: "Aplikasi manajemen layanan servis Toyota ke rumah customer",
};

// Script kecil ini mencegah "flash" tema salah saat halaman pertama kali dimuat,
// dengan membaca preferensi tema dari localStorage sebelum React hydrate.
const themeInitScript = `
(function () {
  try {
    var theme = localStorage.getItem("hps-theme") || "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-theme="dark">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
