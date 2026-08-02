import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MediCore HMS',
  description: 'Hospital Management System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <style>{`
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
          html, body { height: 100%; }
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: #F5F7FA;
            color: #0A1628;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
          * { scrollbar-width: thin; scrollbar-color: #C5D1DE #F0F4F8; }
          *::-webkit-scrollbar { width: 6px; height: 6px; }
          *::-webkit-scrollbar-track { background: #F0F4F8; }
          *::-webkit-scrollbar-thumb { background: #C5D1DE; border-radius: 3px; }
          a { color: inherit; }
          button { font-family: inherit; }
          input, select, textarea { font-family: inherit; }
        `}</style>
      </head>
      <body>
        {children}

        {/* CreateOS Badge */}
        <style>{`
          #createos-badge {
            position: fixed;
            bottom: 12px;
            right: 12px;
            z-index: 9999;
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 6px 10px;
            background: rgba(255,255,255,0.92);
            backdrop-filter: blur(8px);
            border: 1px solid rgba(0,0,0,0.08);
            border-radius: 999px;
            box-shadow: 0 1px 4px rgba(0,0,0,0.10);
            font-size: 11px;
            font-weight: 500;
            color: #374151;
            text-decoration: none;
            font-family: system-ui, sans-serif;
          }
          #createos-badge:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.15); }
          #createos-badge img { width: 14px; height: 14px; }
        `}</style>
        <a id="createos-badge" href="https://createos.sh/app" target="_blank" rel="noopener noreferrer">
          <img src="https://nodeops.network/SymbolBlack.svg" alt="" />
          Built with CreateOS
        </a>
      </body>
    </html>
  );
}
