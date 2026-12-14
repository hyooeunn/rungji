import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { DEMO_USER_ID } from '../common/user.js';
import { categories, users } from './schema.js';

/** 로그인 기능이 붙기 전까지 쓰는 데모 사용자와 기본 카테고리 */
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

await db
  .insert(users)
  .values({ id: DEMO_USER_ID, email: 'demo@rungji.app', name: '데모' })
  .onConflictDoNothing();

const existing = await db.select().from(categories);
if (!existing.length) {
  await db.insert(categories).values([
    { userId: DEMO_USER_ID, name: '국어', color: 'redbean', sortOrder: 0 },
    { userId: DEMO_USER_ID, name: '수학', color: 'caramel', sortOrder: 1 },
    { userId: DEMO_USER_ID, name: '영어', color: 'sky', sortOrder: 2 },
  ]);
}

console.log('데모 사용자와 기본 카테고리를 준비했어요');
await pool.end();
