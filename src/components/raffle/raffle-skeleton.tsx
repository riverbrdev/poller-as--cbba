const BLOCK = "rounded bg-photo-placeholder/70";

/**
 * Placeholder del sorteo mientras se leen la sesión y la participación. Dibuja solo lo que comparten
 * el formulario y "ya participas" (avance, título y los 3 pasos): sin campos ni botones, porque el
 * estado todavía no se conoce.
 */
export function RaffleSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">Cargando…</p>
      <div className="flex animate-pulse flex-col gap-8 motion-reduce:animate-none" aria-hidden="true" aria-busy="true">
        <div className="flex flex-col gap-2">
          <div className="flex h-[22px] items-center">
            <div className={`h-4 w-64 max-w-full ${BLOCK}`} />
          </div>
          <div className="h-3 rounded-full border border-line bg-white" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex h-[25px] items-center">
              <div className={`h-5 w-52 ${BLOCK}`} />
            </div>
            <div className="flex h-[26px] items-center">
              <div className={`h-4 w-80 max-w-full ${BLOCK}`} />
            </div>
          </div>
          <div className="flex flex-col">
            {[0, 1, 2].map((step) => (
              <div key={step} className="flex flex-col">
                <div className="flex items-start gap-4 rounded-2xl border-2 border-line bg-white p-4">
                  <div className="size-12 shrink-0 rounded-full bg-photo-placeholder/70" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1 pr-6">
                    <div className="flex h-[22px] items-center">
                      <div className={`h-4 w-3/5 ${BLOCK}`} />
                    </div>
                    <div className="flex h-[19px] items-center">
                      <div className={`h-3 w-full max-w-sm ${BLOCK}`} />
                    </div>
                    <div className="flex h-[19px] items-center sm:hidden">
                      <div className={`h-3 w-2/3 ${BLOCK}`} />
                    </div>
                  </div>
                </div>
                {step < 2 ? <div className="ml-[41px] h-4 w-0.5 bg-line-strong" /> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
