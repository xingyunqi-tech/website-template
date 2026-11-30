import { getFrontendConfig } from '@/server/services/config';

export async function ContactInfo() {
  const cfg = await getFrontendConfig();
  const address = cfg.footer?.address;
  const email = cfg.social?.email;

  if (!address && !email) return null;

  return (
    <div className="flex flex-col gap-6">
      {address && (
        <div>
          <span className="text-sm text-gray-500">Address</span>
          <p className="mt-1 whitespace-pre-line">{address}</p>
        </div>
      )}
      {email && (
        <div>
          <span className="text-sm text-gray-500">Email</span>
          <a className="mt-1 block underline" href={`mailto:${email}`}>
            {email}
          </a>
        </div>
      )}
    </div>
  );
}
