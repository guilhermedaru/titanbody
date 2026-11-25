import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Titanbody',
  description: 'Personal training and consulting — calm strength.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
