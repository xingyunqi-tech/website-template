'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTRPC } from '@/lib/trpc/react';
import styles from './index.module.scss';

const FIELDS = [
  { key: 'firstName', label: 'First Name', type: 'text', required: true },
  { key: 'lastName', label: 'Last Name', type: 'text', required: true },
  { key: 'email', label: 'Email Address', type: 'email', required: true },
  { key: 'phone', label: 'Phone', type: 'tel', required: false },
  { key: 'company', label: 'Company', type: 'text', required: false },
  { key: 'jobTitle', label: 'Job Title', type: 'text', required: false },
  { key: 'message', label: 'Message', type: 'textarea', required: true },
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

const REQUIRED_MESSAGE = 'This field is required.';
const EMAIL_MESSAGE = 'Please enter a valid email address.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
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
        setForm(INITIAL_FORM);
        setErrors({});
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
        nextErrors[field.key] = REQUIRED_MESSAGE;
      }
    }
    if (!nextErrors.email && form.email && !EMAIL_RE.test(form.email)) {
      nextErrors.email = EMAIL_MESSAGE;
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
        <h2 className={styles.successTitle}>Message sent</h2>
        <p className={styles.successText}>
          Thank you for reaching out. We will get back to you shortly.
        </p>
        <button
          className={styles.linkBtn}
          onClick={() => setSubmitted(false)}
          type="button"
        >
          Send Another Message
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
              {field.label}
              {field.required && <span className={styles.required}> *</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                aria-invalid={!!error}
                className={`${styles.input} ${error ? styles.invalid : ''}`}
                id={id}
                onChange={(e) => handleChange(field.key)(e.target.value)}
                rows={5}
                value={form[field.key]}
              />
            ) : (
              <input
                aria-invalid={!!error}
                className={`${styles.input} ${error ? styles.invalid : ''}`}
                id={id}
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
          {submit.isPending ? 'Submitting...' : 'Send message'}
          {!submit.isPending && <span aria-hidden>→</span>}
        </button>
      </div>
      {submit.isError && (
        <p className={`${styles.full} ${styles.error}`}>
          {submit.error?.message || 'Something went wrong. Please try again.'}
        </p>
      )}
    </form>
  );
}
