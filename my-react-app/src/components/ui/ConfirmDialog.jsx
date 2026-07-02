import Modal from "./Modal";
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  variant = "danger",
}) {
  const varCls = { danger: "btn btn-danger", warning: "btn btn-warning" };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || "Confirm Action"}
      size="sm"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            className={varCls[variant] || "btn btn-danger"}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-slate-600 text-sm">
        {message || "Are you sure? This action cannot be undone."}
      </p>
    </Modal>
  );
}
