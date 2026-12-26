import { BrandArt } from "@/components/brand/brand-logo";
import { BackHomeLink } from "@/components/ui/back-home-link";

export function DetailNotFound({ title, lead }: { title: string; lead: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-card">
        <BrandArt art="icon" sizes="56px" className="mx-auto size-14 rounded-2xl" />
        <h1 className="mt-4 text-2xl font-black tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-ink-muted">{lead}</p>
        <BackHomeLink className="mt-6 w-full" />
      </div>
    </main>
  );
}
