import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import '@fontsource/gowun-dodum/korean-400.css';
import '@fontsource/gowun-dodum/latin-400.css';
import { CrayonFilters } from '@/components/CrayonFilters';
import { Shell } from '@/components/Shell';
import { themeBootScript } from '@/lib/theme';
import './globals.css';

const pretendard = localFont({
  src: '../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  variable: '--font-pretendard',
  weight: '45 920',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '룽지 — AI 스터디 플래너',
  description: '누룽지랑 상담해서 계획을 세우고, 공부한 만큼 하루 칸을 채워요.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fffefb' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1613' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // 테마는 첫 화면 전에 스크립트가 data-theme으로 붙이므로 서버 HTML과 달라도 괜찮다
    <html lang="ko" className={pretendard.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <CrayonFilters />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
