import { Mail, Phone } from "lucide-react";

const ORG_CONTACT = {
  email: "mohdazadchaudhary5@mail.com",
  phoneDisplay: "+91 8530063897",
  phoneHref: "tel:+918530063897",
} as const;

export default function OrgContact({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 ${className}`}>
      <a
        href={`mailto:${ORG_CONTACT.email}`}
        className="inline-flex min-h-6 items-center gap-1.5 rounded-sm font-medium text-stone-500 transition-colors hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
      >
        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {ORG_CONTACT.email}
      </a>
      <a
        href={ORG_CONTACT.phoneHref}
        className="inline-flex min-h-6 items-center gap-1.5 rounded-sm font-medium text-stone-500 transition-colors hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
      >
        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {ORG_CONTACT.phoneDisplay}
      </a>
    </div>
  );
}
