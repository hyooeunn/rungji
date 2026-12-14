import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

/** 인증 사진 저장 폴더. 배포 시에는 S3 같은 저장소로 바꾼다. */
export const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR || 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });
