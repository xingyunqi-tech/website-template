'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { LEAD_FIELD_MAX } from '@/constants/leads';
import type { Messages } from '@/i18n/messages';
import { useTRPC } from '@/lib/trpc/react';
import { LEAD_RESET_EVENT, LEAD_SENT_EVENT } from '../ContactScene';
import styles from './index.module.scss';

const FIELDS = [
  { key: 'firstName', type: 'text', required: true },
  { key: 'lastName', type: 'text', required: true },
  { key: 'email', type: 'email', required: true },
  { key: 'phone', type: 'tel', required: false },
  { key: 'company', type: 'text', required: false },
  { key: 'jobTitle', type: 'text', required: false },
  { key: 'message', type: 'textarea', required: true },
] as const;

type FormKey = (typeof FIELDS)[number]['key'];
type FormData = Record<FormKey, string>;
type FormErrors = Partial<Record<FormKey, string>>;

const INITIAL_FORM: FormData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  company: '',
  jobTitle: '',
  message: '',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SubmitError = {
  data?: {
    httpStatus?: number;
    zodError?: { fieldErrors: { email?: string[] } } | null;
  } | null;
};

const isEmailRejected = (err: SubmitError) =>
  !!err.data?.zodError?.fieldErrors.email;

export function ContactForm({
  messages: t,
}: {
  messages: Messages['contact'];
}) {
  const trpc = useTRPC();
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const submit = useMutation(
    trpc.leads.submitContact.mutationOptions({
      onSuccess: () => {
        setSubmitted(true);
        window.dispatchEvent(new Event(LEAD_SENT_EVENT));
        setForm(INITIAL_FORM);
        setErrors({});
      },
      onError: (err) => {
        if (isEmailRejected(err)) setErrors({ email: t.invalidEmail });
      },
    }),
  );

  const handleChange = (key: FormKey) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    for (const field of FIELDS) {
      if (field.required && !form[field.key].trim()) {
        nextErrors[field.key] = t.required;
      }
    }
    if (!nextErrors.email && form.email && !EMAIL_RE.test(form.email)) {
      nextErrors.email = t.invalidEmail;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    submit.mutate({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone || undefined,
      company: form.company || undefined,
      jobTitle: form.jobTitle || undefined,
      message: form.message,
      website: honeypot || undefined,
      elapsedMs: startedAt.current ? Date.now() - startedAt.current : undefined,
    });
  };

  if (submitted) {
    return (
      <div className={styles.success}>
        <span aria-hidden className={styles.successIcon}>
          ✓
        </span>
        <h2 className={styles.successTitle}>{t.successTitle}</h2>
        <p className={styles.successText}>{t.successText}</p>
        <button
          className={styles.linkBtn}
          onClick={() => {
            setSubmitted(false);
            window.dispatchEvent(new Event(LEAD_RESET_EVENT));
          }}
          type="button"
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <div aria-hidden className={styles.honeypot}>
        <label htmlFor="contact-website">Website</label>
        <input
          autoComplete="off"
          id="contact-website"
          name="website"
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          type="text"
          value={honeypot}
        />
      </div>
      {FIELDS.map((field) => {
        const id = `contact-${field.key}`;
        const error = errors[field.key];
        return (
          <div
            className={`${styles.field} ${field.type === 'textarea' ? styles.full : ''}`}
            key={field.key}
          >
            <label className={styles.label} htmlFor={id}>
              {t.fields[field.key]}
              {field.required && <span className={styles.required}> *</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                aria-invalid={!!error}
                className={`${styles.input} ${error ? styles.invalid : ''}`}
                id={id}
                maxLength={LEAD_FIELD_MAX[field.key]}
                onChange={(e) => handleChange(field.key)(e.target.value)}
                rows={5}
                value={form[field.key]}
              />
            ) : (
              <input
                aria-invalid={!!error}
                className={`${styles.input} ${error ? styles.invalid : ''}`}
                id={id}
                maxLength={LEAD_FIELD_MAX[field.key]}
                onChange={(e) => handleChange(field.key)(e.target.value)}
                type={field.type}
                value={form[field.key]}
              />
            )}
            {error && <p className={styles.error}>{error}</p>}
          </div>
        );
      })}
      <div className={`${styles.full} ${styles.actions}`}>
        <button
          className={styles.submit}
          disabled={submit.isPending}
          type="submit"
        >
          {submit.isPending ? t.submitting : t.submit}
          {!submit.isPending && <span aria-hidden>→</span>}
        </button>
      </div>
      {submit.isError && !isEmailRejected(submit.error) && (
        <p className={`${styles.full} ${styles.error}`}>
          {submit.error.data?.httpStatus === 429 ? t.tooMany : t.failed}
        </p>
      )}
    </form>
  );
}
