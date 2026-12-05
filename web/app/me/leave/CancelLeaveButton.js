'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { post } from '@/lib/client';
import { useToast } from '@/lib/toast';

export default function CancelLeaveButton({ id }) {
  const router = useRouter();
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      await post(`/api/leave/${id}/cancel`);
      showToast('Leave request cancelled', 'error');
      router.refresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="btn" disabled={busy} onClick={cancel}>
      {busy ? 'Cancelling…' : 'Cancel'}
    </button>
  );
}
