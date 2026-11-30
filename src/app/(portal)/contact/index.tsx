import { ContactForm } from './ContactForm';
import { ContactInfo } from './ContactInfo';

export default function ContactView() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <h1 className="text-4xl font-semibold">Contact</h1>
      <div className="mt-10 grid gap-12 md:grid-cols-[2fr_1fr]">
        <ContactForm />
        <ContactInfo />
      </div>
    </section>
  );
}
