import "./globals.css";

export const metadata = {
  title: "Dune: Part Three Showtime Poll",
  description: "Vote for the best date and showtime.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
