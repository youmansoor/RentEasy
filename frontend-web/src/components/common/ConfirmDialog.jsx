import { Modal } from './Modal';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  loading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title}>
    <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary)', marginBottom: 20 }}>{message}</p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
        Cancel
      </button>
      <button type="button" className={`btn btn-${confirmVariant}`} onClick={onConfirm} disabled={loading}>
        {loading ? 'Processing...' : confirmLabel}
      </button>
    </div>
  </Modal>
);
