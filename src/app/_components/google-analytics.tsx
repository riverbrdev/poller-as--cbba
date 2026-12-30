import Script from "next/script";
import { getAnalyticsId, ROOM_URL_PATTERN } from "@/app/_lib/analytics";

/**
 * Apaga GA4 en cuanto el documento pasa por el link de una sala, y lo deja apagado hasta recargar:
 * así el token no sale ni como página vista ni como referente de la siguiente. Debe correr antes que
 * gtag.js, para que el cambio de ruta se vea aquí antes que en su medición automática.
 */
export function roomGuardScript(id: string): string {
  return `(function(){
var room = ${ROOM_URL_PATTERN};
function guard(url) { if (room.test(String(url).replace(/%2f/gi, '/'))) window['ga-disable-${id}'] = true; }
guard(location.href);
guard(document.referrer);
['pushState', 'replaceState'].forEach(function (name) {
  var original = history[name];
  history[name] = function (state, title, url) {
    if (url != null) guard(url);
    return original.apply(this, arguments);
  };
});
addEventListener('popstate', function () { guard(location.href); }, true);
})();`;
}

/** GA4 usa la medición mejorada del historial para las navegaciones de Next.js. */
export function GoogleAnalytics() {
  const id = getAnalyticsId(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    process.env.NODE_ENV,
    process.env.VERCEL_ENV,
  );
  if (!id) return null;

  return (
    <>
      <Script id="comideli-ga4-init" strategy="afterInteractive">
        {`${roomGuardScript(id)}
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${id}', {
  allow_google_signals: false,
  allow_ad_personalization_signals: false
});`}
      </Script>
      <Script
        id="comideli-ga4-loader"
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
      />
    </>
  );
}
