const BLOCK = "rounded bg-photo-placeholder/70";

/** Placeholder del duelo, con la misma maqueta que `VersusBoard` para que nada salte al llegar. */
export function VersusSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">Cargando el duelo…</p>
      <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true" aria-busy="true">
        <div className="mb-8 flex flex-col items-center">
          <div className="h-[34px] w-52 rounded-full border border-brand/20 bg-brand-soft" />
          <div className="mt-5 flex flex-col items-center">
            <div className="flex h-10 items-center sm:h-12">
              <div className={`h-7 w-56 sm:h-9 sm:w-72 ${BLOCK}`} />
            </div>
            <div className="flex h-10 items-center sm:h-12">
              <div className={`h-7 w-52 sm:h-9 sm:w-64 ${BLOCK}`} />
            </div>
          </div>
          <div className="mt-4 flex w-full max-w-lg flex-col items-center">
            <div className="flex h-6 w-full justify-center py-1.5">
              <div className={`h-3 w-11/12 ${BLOCK}`} />
            </div>
            <div className="flex h-6 w-full justify-center py-1.5 sm:hidden">
              <div className={`h-3 w-2/5 ${BLOCK}`} />
            </div>
          </div>
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-4">
          <div className="flex h-5 items-center">
            <div className={`h-4 w-52 ${BLOCK}`} />
          </div>
          <div className="flex h-5 items-center">
            <div className={`h-3 w-32 ${BLOCK}`} />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1].map((card) => (
            <div key={card} className="overflow-hidden rounded-2xl border border-brand/20 bg-white shadow-card">
              <div className="flex justify-center border-b border-line bg-brand-soft p-8">
                <div className="aspect-square w-32 rounded-2xl bg-photo-placeholder sm:w-40" />
              </div>
              <div className="p-5 sm:p-6">
                <div className="mb-2 flex h-4 items-center">
                  <div className={`h-3 w-16 ${BLOCK}`} />
                </div>
                <div className="flex h-8 items-center">
                  <div className={`h-6 w-40 ${BLOCK}`} />
                </div>
                <div className="mt-6 flex h-10 items-end justify-between gap-2">
                  <div className={`h-9 w-16 ${BLOCK}`} />
                  <div className={`mb-1 h-3.5 w-14 ${BLOCK}`} />
                </div>
                <div className="mt-3 h-2 rounded-full bg-brand-soft" />
                <div className="mt-6 h-12 rounded-xl bg-photo-placeholder" />
                <div className="mt-2 flex h-11 items-center justify-center">
                  <div className={`h-3 w-20 ${BLOCK}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-6 flex max-w-lg flex-col items-center">
          {["w-full", "w-11/12", "w-2/3 sm:hidden"].map((width) => (
            <div key={width} className={`flex h-6 justify-center py-1.5 ${width}`}>
              <div className={`h-3 w-full ${BLOCK}`} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
