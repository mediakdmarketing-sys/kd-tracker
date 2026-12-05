'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { del } from '@/lib/client';
import { useToast } from '@/lib/toast';

function ConfirmDialog({ name, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { if (mounted) cancelRef.current?.focus(); }, [mounted]);
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted, onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="presentation"
      onClick={onCancel}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="del-title"
        aria-describedby="del-msg"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '24px 28px',
          maxWidth: 420,
          width: '90vw',
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        }}
      >
        <div id="del-title" style={{ fontWeight: 650, fontSize: 15, marginBottom: 10 }}>
          Permanently delete employee?
        </div>
        <div id="del-msg" style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.55, marginBottom: 22 }}>
          All data for <strong>{name}</strong> — shifts, screenshots, payroll, leave — will be
          deleted forever. This cannot be undone.
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            Delete permanently
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Trash-icon button that appears in the employee table row.
 * Only rendered for account admins (caller must gate rendering).
 * Shows a confirmation dialog before deleting.
 */
export default function DeleteEmployeeButton({ employeeId, employeeName }) {
  const router = useRouter();
  const showToast = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleConfirm() {
    setShowDialog(false);
    setBusy(true);
    setError(null);
    try {
      await del(`/api/admin/employees/${employeeId}`);
      showToast(`${employeeName} deleted permanently`, 'error');
      router.refresh();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-danger"
        disabled={busy}
        title={`Delete ${employeeName}`}
        onClick={() => setShowDialog(true)}
        style={{ padding: '4px 10px', fontSize: 13 }}
      >
        {busy ? '…' : 'Delete'}
      </button>

      {error && (
        <span style={{ fontSize: 12, color: 'var(--danger)', marginLeft: 6 }}>
          {error}
        </span>
      )}

      {showDialog && (
        <ConfirmDialog
          name={employeeName}
          onConfirm={handleConfirm}
          onCancel={() => setShowDialog(false)}
        />
      )}
    </>
  );
}
