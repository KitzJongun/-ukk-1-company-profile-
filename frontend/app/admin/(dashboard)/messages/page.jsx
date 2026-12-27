"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DataTable from "@/components/admin/DataTable";
import Modal from "@/components/admin/Modal";
import Toast from "@/components/admin/Toast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { deleteContact, getAdminContacts, markContactRead, replyContact } from "@/lib/api";
import { clearSession, describeError, formatDateTime, getToken } from "@/lib/admin";

const PER_PAGE = 10;

export default function AdminMessagesPage() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const load = useCallback(
    async (targetPage) => {
      const token = getToken();

      if (!token) {
        router.replace("/admin/login");
        return;
      }

      setLoading(true);
      setError("");

      try {
        const payload = await getAdminContacts(token, {
          page: targetPage,
          perPage: PER_PAGE,
          unread: unreadOnly,
        });
        const rows = payload?.data ?? [];

        // Halaman terakhir bisa jadi kosong setelah penghapusan: mundur satu halaman.
        if (rows.length === 0 && (payload?.meta?.current_page ?? 1) > 1) {
          setPage((current) => Math.max(1, current - 1));
          return;
        }

        setItems(rows);
        setMeta(payload?.meta ?? null);
      } catch (requestError) {
        if (requestError?.status === 401) {
          clearSession();
          router.replace("/admin/login");
          return;
        }

        setError(describeError(requestError));
      } finally {
        setLoading(false);
      }
    },
    [router, unreadOnly]
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  const openMessage = async (message) => {
    setSelected(message);
    setReplyText("");

    if (message.is_read) return;

    try {
      await markContactRead(getToken(), message.id);
      setItems((prev) =>
        prev.map((item) => (item.id === message.id ? { ...item, is_read: true } : item))
      );
      setSelected((current) =>
        current && current.id === message.id ? { ...current, is_read: true } : current
      );
    } catch {
      // Gagal menandai dibaca tidak boleh menghalangi admin membaca pesan.
    }
  };

  const handleReply = async () => {
    if (!selected || !replyText.trim()) return;
    const token = getToken();
    if (!token) {
      router.replace("/admin/login");
      return;
    }

    setReplying(true);
    try {
      const result = await replyContact(token, selected.id, replyText.trim());
      const newReply = result?.data ?? {
        id: Date.now(),
        body: replyText.trim(),
        created_at: new Date().toISOString(),
      };

      setSelected((current) =>
        current
          ? { ...current, is_read: true, replies: [...(current.replies ?? []), newReply] }
          : current
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === selected.id ? { ...item, is_read: true } : item
        )
      );
      setReplyText("");
      setToast(result?.message || "Balasan tersimpan.");
    } catch (requestError) {
      if (requestError?.status === 401) {
        clearSession();
        router.replace("/admin/login");
        return;
      }
      setError(describeError(requestError));
    } finally {
      setReplying(false);
    }
  };

  const handleDelete = (message) => {
    setConfirmTarget(message);
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    setError("");

    try {
      await deleteContact(getToken(), confirmTarget.id);

      if (selected?.id === confirmTarget.id) setSelected(null);

      setToast("Pesan berhasil dihapus.");
      setConfirmTarget(null);
      await load(page);
    } catch (requestError) {
      setError(describeError(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const toggleUnread = () => {
    setPage(1);
    setUnreadOnly((value) => !value);
  };

  const lastPage = meta?.last_page ?? 1;

  const columns = [
    {
      key: "name",
      header: "Pengirim",
      render: (message) => (
        <div className="flex items-start gap-2">
          <span
            aria-hidden="true"
            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
              message.is_read ? "bg-transparent" : "bg-brand-500"
            }`}
          />
          <div className="min-w-0">
            <p
              className={`max-w-[130px] truncate text-slate-900 sm:max-w-none ${
                message.is_read ? "font-medium" : "font-semibold"
              }`}
            >
              {message.name}
            </p>
            <p className="max-w-[130px] truncate text-xs text-slate-500 sm:max-w-none">
              {message.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "message",
      header: "Pesan",
      className: "hidden sm:table-cell",
      render: (message) => (
        <p className="max-w-md truncate text-slate-600">{message.message}</p>
      ),
    },
    {
      key: "status",
      header: "Status",
      className: "hidden sm:table-cell",
      render: (message) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            message.is_read
              ? "bg-slate-100 text-slate-600"
              : "bg-brand-50 text-brand-700"
          }`}
        >
          {message.is_read ? "Dibaca" : "Baru"}
        </span>
      ),
    },
    {
      key: "created_at",
      header: "Diterima",
      className: "hidden sm:table-cell",
      render: (message) => formatDateTime(message.created_at),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (message) => (
        <div className="flex w-[104px] flex-wrap justify-end gap-1.5 sm:w-auto sm:flex-nowrap sm:gap-2">
          <button
            type="button"
            onClick={() => openMessage(message)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Lihat
          </button>
          <button
            type="button"
            onClick={() => handleDelete(message)}
            disabled={deleting}
            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
          >
            Hapus
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Pesan kontak</h2>
          <p className="text-sm text-slate-600">
            Pesan yang dikirim melalui formulir kontak di website publik.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleUnread}
            aria-pressed={unreadOnly}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
              unreadOnly
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Belum dibaca
          </button>
          <button
            type="button"
            onClick={() => load(page)}
            disabled={loading}
            className="btn-outline"
          >
            Muat ulang
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <DataTable
        columns={columns}
        rows={items}
        loading={loading}
        emptyMessage={
          unreadOnly ? "Tidak ada pesan yang belum dibaca." : "Belum ada pesan masuk."
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <p>
          {meta && meta.total > 0
            ? `Menampilkan ${meta.from}–${meta.to} dari ${meta.total} pesan`
            : "Tidak ada pesan"}
        </p>

        {lastPage > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              ← Sebelumnya
            </button>
            <span className="text-slate-500">
              Halaman {page} dari {lastPage}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
              disabled={loading || page >= lastPage}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Berikutnya →
            </button>
          </div>
        )}
      </div>

      <Modal
        open={selected !== null}
        title="Detail pesan"
        onClose={() => setSelected(null)}
        size="sm"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Pengirim
              </p>
              <p className="mt-1 font-medium text-slate-900">{selected.name}</p>
              <a
                href={`mailto:${selected.email}`}
                className="text-brand-700 hover:underline"
              >
                {selected.email}
              </a>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Diterima
              </p>
              <p className="mt-1 text-slate-700">{formatDateTime(selected.created_at)}</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Pesan
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">
                {selected.message}
              </p>
            </div>

            {(selected.replies ?? []).length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Balasan terkirim
                </p>
                {(selected.replies ?? []).map((reply) => (
                  <div
                    key={reply.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  >
                    <p className="whitespace-pre-line leading-relaxed">{reply.body}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDateTime(reply.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="reply-text"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Balas pesan
              </label>
              <textarea
                id="reply-text"
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                rows={4}
                placeholder="Tulis balasan yang akan dikirim ke email pengirim..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleReply}
                  disabled={replying || !replyText.trim()}
                  className="btn-primary"
                >
                  {replying ? "Mengirim..." : "Kirim balasan"}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <a
                href={`mailto:${selected.email}`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Balas email
              </a>
              <button
                type="button"
                onClick={() => handleDelete(selected)}
                disabled={deleting}
                className="inline-flex items-center justify-center rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Hapus pesan"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast} onClose={() => setToast("")} />

      <ConfirmDialog
        open={confirmTarget !== null}
        title="Hapus pesan"
        message={confirmTarget ? `Hapus pesan dari "${confirmTarget.name}"?` : ""}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
