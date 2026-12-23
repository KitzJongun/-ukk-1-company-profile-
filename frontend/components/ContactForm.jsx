"use client";

import { useEffect, useRef, useState } from "react";
import { sendContactMessage } from "@/lib/api";

const MESSAGE_MAX = 5000;
const FIELD_ORDER = ["name", "email", "phone", "subject", "message"];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  website: "",
};

const fieldLabels = {
  name: "Nama",
  email: "Email",
  phone: "Telepon",
  subject: "Subjek",
  message: "Pesan",
};

const baseInputClass =
  "w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition disabled:bg-slate-50 disabled:text-slate-500";

function inputClass(hasError) {
  return `${baseInputClass} ${
    hasError
      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
  }`;
}

/**
 * Validasi sisi klien agar pengguna langsung mendapat umpan balik sebelum
 * request dikirim. Backend tetap memvalidasi ulang sebagai lapisan utama.
 */
function validateField(name, value) {
  const trimmed = value.trim();

  if (name === "name") {
    if (!trimmed) return "Mohon isi nama Anda.";
    if (trimmed.length > 255) return "Nama maksimal 255 karakter.";
  }

  if (name === "email") {
    if (!trimmed) return "Mohon isi alamat email.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Format email belum tepat. Contoh: nama@perusahaan.com.";
    }
    if (trimmed.length > 255) return "Email maksimal 255 karakter.";
  }

  if (name === "phone" && trimmed.length > 50) {
    return "Telepon maksimal 50 karakter.";
  }

  if (name === "subject" && trimmed.length > 255) {
    return "Subjek maksimal 255 karakter.";
  }

  if (name === "message") {
    if (!trimmed) return "Mohon tuliskan pesan Anda.";
    if (value.length > MESSAGE_MAX) {
      return `Pesan maksimal ${MESSAGE_MAX.toLocaleString("id-ID")} karakter.`;
    }
  }

  return "";
}

export default function ContactForm() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [feedback, setFeedback] = useState("");
  const successRef = useRef(null);

  const isSubmitting = status === "submitting";
  const errorFields = FIELD_ORDER.filter((field) => errors[field]);
  const messageLength = form.message.length;
  const isMessageNearLimit = messageLength > MESSAGE_MAX * 0.9;

  useEffect(() => {
    if (status === "success") {
      successRef.current?.focus();
    }
  }, [status]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Begitu pengguna memperbaiki isian, error field tersebut hilang.
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

    if (status === "error") {
      setStatus("idle");
      setFeedback("");
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    if (name === "website") return;

    const message = validateField(name, value);
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[name] = [message];
      else delete next[name];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const clientErrors = {};
    FIELD_ORDER.forEach((field) => {
      const message = validateField(field, form[field]);
      if (message) clientErrors[field] = [message];
    });

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus("error");
      setFeedback(
        `Masih ada ${Object.keys(clientErrors).length} kolom yang perlu diperbaiki. Periksa pesan di bawah kolom terkait.`
      );
      const firstInvalid = FIELD_ORDER.find((field) => clientErrors[field]);
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setStatus("submitting");
    setErrors({});
    setFeedback("");

    try {
      await sendContactMessage(form);
      setForm(emptyForm);
      setStatus("success");
      setFeedback(
        "Terima kasih! Pesan Anda sudah kami terima dan masuk ke inbox tim. Kami biasanya membalas dalam 1×24 jam kerja."
      );
    } catch (error) {
      // Laravel mengembalikan 422 dengan error.errors per field.
      const serverErrors = error.errors ?? {};
      setErrors(serverErrors);
      setStatus("error");
      setFeedback(
        Object.keys(serverErrors).length > 0
          ? "Periksa kembali data yang Anda isi. Kami sudah menandai kolom yang perlu diperbaiki."
          : error.message || "Pesan gagal dikirim. Silakan coba lagi beberapa saat lagi."
      );

      const firstInvalid = FIELD_ORDER.find((field) => serverErrors[field]);
      if (firstInvalid) {
        document.getElementById(firstInvalid)?.focus();
      }
    }
  };

  const renderError = (field) =>
    errors[field] ? (
      <p id={`${field}-error`} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
        <span aria-hidden="true">!</span>
        <span>{errors[field][0]}</span>
      </p>
    ) : null;

  const describedBy = (field, hintId) => {
    const ids = [];
    if (errors[field]) ids.push(`${field}-error`);
    if (hintId) ids.push(hintId);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="space-y-6">
      {status === "success" && (
        <div
          ref={successRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3.5 text-sm text-green-800 outline-none focus:ring-2 focus:ring-green-300"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-green-600 text-xs font-bold text-white"
          >
            ✓
          </span>
          <p className="leading-relaxed">{feedback}</p>
        </div>
      )}

      {status === "error" && feedback && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
        >
          <p className="font-semibold">Pesan belum terkirim</p>
          <p className="mt-0.5 leading-relaxed">{feedback}</p>
          {errorFields.length > 0 && (
            <p className="mt-1.5 text-xs text-red-600">
              Kolom bermasalah: {errorFields.map((field) => fieldLabels[field]).join(", ")}.
            </p>
          )}
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Data diri</h3>
          <p className="text-xs text-slate-500">
            <span aria-hidden="true" className="text-red-600">*</span> wajib diisi
          </p>
        </div>

        <div className="mt-4 space-y-5">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Nama <span aria-hidden="true" className="text-red-600">*</span>
              <span className="sr-only"> (wajib diisi)</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              maxLength={255}
              autoComplete="name"
              disabled={isSubmitting}
              placeholder="Contoh: Budi Santoso"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={describedBy("name", "name-hint")}
              className={inputClass(Boolean(errors.name))}
            />
            {renderError("name")}
            {!errors.name && (
              <p id="name-hint" className="mt-1.5 text-xs text-slate-500">
                Nama lengkap atau nama panggilan yang nyaman kami gunakan.
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email <span aria-hidden="true" className="text-red-600">*</span>
                <span className="sr-only"> (wajib diisi)</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                maxLength={255}
                autoComplete="email"
                disabled={isSubmitting}
                placeholder="nama@perusahaan.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={describedBy("email", "email-hint")}
                className={inputClass(Boolean(errors.email))}
              />
              {renderError("email")}
              {!errors.email && (
                <p id="email-hint" className="mt-1.5 text-xs text-slate-500">
                  Balasan kami dikirim ke alamat ini.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-slate-700">
                Telepon{" "}
                <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={50}
                autoComplete="tel"
                disabled={isSubmitting}
                placeholder="Contoh: 0812 3456 7890"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={describedBy("phone", "phone-hint")}
                className={inputClass(Boolean(errors.phone))}
              />
              {renderError("phone")}
              {!errors.phone && (
                <p id="phone-hint" className="mt-1.5 text-xs text-slate-500">
                  Bila ingin dihubungi via telepon/WhatsApp.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="text-sm font-semibold text-slate-900">Kebutuhan Anda</h3>

        <div className="mt-4 space-y-5">
          <div>
            <label htmlFor="subject" className="mb-1.5 block text-sm font-medium text-slate-700">
              Subjek <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              id="subject"
              name="subject"
              type="text"
              value={form.subject}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={255}
              disabled={isSubmitting}
              placeholder="Contoh: Konsultasi pembuatan website company profile"
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={describedBy("subject", "subject-hint")}
              className={inputClass(Boolean(errors.subject))}
            />
            {renderError("subject")}
            {!errors.subject && (
              <p id="subject-hint" className="mt-1.5 text-xs text-slate-500">
                Tuliskan topik singkat agar pesan Anda lebih mudah kami teruskan ke tim yang tepat.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-slate-700">
              Pesan <span aria-hidden="true" className="text-red-600">*</span>
              <span className="sr-only"> (wajib diisi)</span>
            </label>
            <textarea
              id="message"
              name="message"
              rows={6}
              value={form.message}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              maxLength={MESSAGE_MAX}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={describedBy("message", "message-hint")}
              className={`${inputClass(Boolean(errors.message))} resize-y`}
              placeholder="Ceritakan kebutuhan Anda: jenis proyek, target waktu, dan hal yang paling ingin dicapai..."
            />
            {renderError("message")}
            <div className="mt-1.5 flex flex-wrap items-start justify-between gap-2">
              {!errors.message ? (
                <p id="message-hint" className="text-xs text-slate-500">
                  Semakin jelas ceritanya, semakin tepat saran yang bisa kami berikan.
                </p>
              ) : (
                <span />
              )}
              <p
                className={`ml-auto shrink-0 text-xs tabular-nums ${
                  isMessageNearLimit ? "font-medium text-amber-600" : "text-slate-400"
                }`}
              >
                {messageLength.toLocaleString("id-ID")} / {MESSAGE_MAX.toLocaleString("id-ID")} karakter
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Honeypot anti-bot: tidak terlihat dan tidak bisa di-tab pengguna. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={handleChange}
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-500">
          Data yang Anda kirim hanya digunakan untuk membalas pesan ini.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full shrink-0 sm:w-auto"
        >
          {isSubmitting ? (
            <>
              <span
                aria-hidden="true"
                className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
              Mengirim pesan...
            </>
          ) : (
            "Kirim pesan"
          )}
        </button>
      </div>
    </form>
  );
}
