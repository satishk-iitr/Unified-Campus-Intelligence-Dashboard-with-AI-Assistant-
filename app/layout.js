import './globals.css';

export const metadata = {
  title: 'CampusIQ — Unified Campus Intelligence Dashboard',
  description:
    'A unified web dashboard with an AI assistant that queries independent MCP servers for campus data — library, cafeteria, events, and academics.',
  keywords: [
    'campus dashboard',
    'AI assistant',
    'university',
    'MCP',
    'library',
    'cafeteria',
    'events',
    'academics',
  ],
  authors: [{ name: 'CampusIQ Team' }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
