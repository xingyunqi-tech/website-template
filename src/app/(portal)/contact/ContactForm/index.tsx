'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTRPC } from '@/lib/trpc/react';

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

const inputClass =
  'w-full rounded border border-gray-300 px-3 py-2 outline-none focus:border-[var(--portal-primary)]';

export function ContactForm() {
  const trpc = useTRPC();
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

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
    });
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>Thank you for reaching out. We will get back to you shortly.</p>
        <button
          className="underline"
          onClick={() => setSubmitted(false)}
          type="button"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit}>
      {FIELDS.map((field) => {
        const id = `contact-${field.key}`;
        const error = errors[field.key];
        return (
          <div key={field.key}>
            <label className="mb-1 block text-sm" htmlFor={id}>
              {field.label}
              {field.required && <span className="text-red-500"> *</span>}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                className={inputClass}
                id={id}
                onChange={(e) => handleChange(field.key)(e.target.value)}
                rows={5}
                value={form[field.key]}
              />
            ) : (
              <input
                className={inputClass}
                id={id}
                onChange={(e) => handleChange(field.key)(e.target.value)}
                type={field.type}
                value={form[field.key]}
              />
            )}
            {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
          </div>
        );
      })}
      <button
        className="self-start rounded bg-[var(--portal-primary)] px-6 py-2 text-white disabled:opacity-60"
        disabled={submit.isPending}
        type="submit"
      >
        {submit.isPending ? 'Submitting...' : 'Submit'}
      </button>
      {submit.isError && (
        <p className="text-sm text-red-500">
          {submit.error?.message || 'Something went wrong. Please try again.'}
        </p>
      )}
    </form>
  );
}
