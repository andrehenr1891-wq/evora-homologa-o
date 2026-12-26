import type { ReactNode } from "react";

interface InstitutionalHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  notice?: string;
}

export function InstitutionalHeader({
  eyebrow,
  title,
  description,
  notice,
}: InstitutionalHeaderProps) {
  return (
    <header className="mb-12 max-w-3xl">
      <div className="eyebrow">
        <span /> {eyebrow}
      </div>
      <h1 className="mt-5 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
        {title}
      </h1>
      <p className="mt-5 text-base leading-8 text-muted-foreground">{description}</p>
      {notice && (
        <aside className="notice" role="note">
          {notice}
        </aside>
      )}
    </header>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}
