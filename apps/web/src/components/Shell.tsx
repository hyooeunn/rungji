'use client';

import { formatClock } from '@rungji/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { categoryLookup } from '@/lib/category';
import { useActiveSession, useCategories, useNow } from '@/lib/hooks';
import { Reminders } from './Reminders';
import { Rungji } from './Rungji';
import { ThemeToggle } from './ThemeToggle';
import styles from './Shell.module.css';

const NAV = [
  { href: '/', label: '오늘' },
  { href: '/consult', label: '상담' },
  { href: '/plan', label: '계획 시트' },
  { href: '/calendar', label: '캘린더' },
  { href: '/reflection', label: '회고' },
  { href: '/categories', label: '과목' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: active } = useActiveSession();
  const { data: categories } = useCategories();
  const now = useNow(1000);
  const session = active?.session;
  const cats = categoryLookup(categories);
  const elapsed = session ? (now.getTime() - new Date(session.startedAt).getTime()) / 1000 : 0;

  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <Link href="/" className={styles.brand}>
          <Rungji mood={session ? 'focus' : 'idle'} size={40} title="룽지" />
          <span className="display">룽지</span>
        </Link>

        <nav className={styles.nav} aria-label="메뉴">
          {NAV.map((item) => {
            const on = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={styles.navItem} aria-current={on ? 'page' : undefined}>
                <span className={styles.navLabel}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sideFoot}>
          {session && (
            <Link href="/" className={styles.miniTimer}>
              <span className="dot" style={{ background: cats.color(session.categoryId) }} />
              <span className={styles.miniName}>{cats.name(session.categoryId)}</span>
              <span className="num">{formatClock(elapsed)}</span>
            </Link>
          )}
          <Reminders />
          <ThemeToggle />
        </div>
      </aside>

      <main className={styles.main}>{children}</main>
    </div>
  );
}
