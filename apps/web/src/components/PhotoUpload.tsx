'use client';

import type { Photo } from '@rungji/shared';
import { useRef, useState } from 'react';
import { api } from '@/lib/api';

/** 인증 사진 올리기. 폰에서는 카메라가 바로 열린다. */
export function PhotoUpload({
  date,
  taskId,
  sessionId,
  label = '인증 사진 올리기',
  className = 'btn',
  onUploaded,
}: {
  date: string;
  taskId?: string | null;
  sessionId?: string | null;
  label?: string;
  className?: string;
  onUploaded?: (photo: Photo) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    form.append('date', date);
    if (taskId) form.append('taskId', taskId);
    if (sessionId) form.append('sessionId', sessionId);
    try {
      onUploaded?.(await api<Photo>('/photos', { method: 'POST', body: form }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? '올리는 중…' : label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="visually-hidden"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
      {error && <p className="error-text">{error}</p>}
    </>
  );
}
