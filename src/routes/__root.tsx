import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { GOOGLE_ADS_ID } from "../lib/google-ads";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou mudou de endereço.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Ir para o início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente de novo ou volte para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar de novo
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ir para o início
          </a>
        </div>
      </div>
    </div>
  );
}

const META_PIXEL_SCRIPT = `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '757694619908324');
fbq('track', 'PageView');`;

// O GTM só carrega depois que a página termina de carregar: ele não é usado
// para as conversões (o Pixel e o Clarity seguem na hora) e disputava rede e
// processamento com a primeira dobra no celular.
const GTM_HEAD_SCRIPT = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var go=function(){var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);};
if(d.readyState==='complete'){setTimeout(go,1500)}else{w.addEventListener('load',function(){setTimeout(go,1500)})}
})(window,document,'script','dataLayer','GTM-TC7FD6LM');`;

// Pixel do ChatGPT Ads (OpenAI). A conversão "registration_completed" só sai
// no /obrigado, ou seja, só para quem fatura, como o Lead da Meta.
// Desde 2026-10-28 (campanha parada) o oaiq.min.js só baixa depois do load,
// como o GTM; a fila (oaiq.q) guarda o que for chamado antes. Debug desligado.
const OPENAI_PIXEL_SCRIPT = `!function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var go=function(){var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f)};if(d.readyState==='complete'){setTimeout(go,1500)}else{w.addEventListener('load',function(){setTimeout(go,1500)})}}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");oaiq("init",{pixelId:"MEsGYuAUsMpqVqv29bHnpY"});`;

// Tag do Google Ads. A função gtag e a fila (dataLayer) existem na hora, e a
// conversão só sai no /obrigado. Desde 2026-10-28 (campanha parada) o gtag.js
// só baixa depois do load, como o GTM: no celular ele pesava ~160 KB e ~600 ms
// de processamento na primeira dobra. O gclid continua salvo pelo formulário.
const GOOGLE_ADS_SCRIPT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GOOGLE_ADS_ID}',{allow_enhanced_conversions:true});(function(w,d){var go=function(){var j=d.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}';d.head.appendChild(j)};if(d.readyState==='complete'){setTimeout(go,1500)}else{w.addEventListener('load',function(){setTimeout(go,1500)})}})(window,document);`;

const CLARITY_SCRIPT = `(function(c,l,a,r,i,t,y){
c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "xyl21t9jeh");`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Legacy BrandCo. — Estratégia e identidade visual de marca" },
      {
        name: "description",
        content:
          "Consultoria brasileira de estratégia de marca e identidade visual para negócios que querem posicionar, atrair e convencer.",
      },
      {
        property: "og:title",
        content: "Legacy BrandCo. — Estratégia e identidade visual de marca",
      },
      {
        property: "og:description",
        content: "Estratégia e identidade visual para marcas que querem liderar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "twitter:title",
        content: "Legacy BrandCo. — Estratégia e identidade visual de marca",
      },
      {
        name: "twitter:description",
        content: "Estratégia e identidade visual para marcas que querem liderar.",
      },
      // O site é todo em português. Sem isto o Chrome do Android traduzia a
      // página sozinho, e a tradução mexe no DOM por fora do React: o player de
      // /v/ caía em "Esta página não carregou" no primeiro toque.
      { name: "google", content: "notranslate" },
      {
        property: "og:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/f55bfd27-1b4e-4c85-998c-a4f501487f18/id-preview-a74339ee--4ed7aee0-bd7d-4037-9ba7-4c3cfcd58b79.lovable.app-1782344061066.png",
      },
      {
        name: "twitter:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/f55bfd27-1b4e-4c85-998c-a4f501487f18/id-preview-a74339ee--4ed7aee0-bd7d-4037-9ba7-4c3cfcd58b79.lovable.app-1782344061066.png",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Briefing e portal de clientes: sem pixels, GTM nem Clarity (que grava a tela).
// As respostas e os documentos dos clientes não podem ir para ferramenta de anúncio.
const PAGINAS_PRIVADAS = /^\/(briefing|clientes)(\/|$)/;

function RootShell({ children }: { children: ReactNode }) {
  const privada = useRouterState({ select: (s) => PAGINAS_PRIVADAS.test(s.location.pathname) });
  if (privada) {
    return (
      <html lang="pt-BR" translate="no">
        <head>
          <HeadContent />
        </head>
        <body>
          {children}
          <Scripts />
        </body>
      </html>
    );
  }
  return (
    <html lang="pt-BR" translate="no">
      <head>
        <HeadContent />
        <script id="openai-pixel" dangerouslySetInnerHTML={{ __html: OPENAI_PIXEL_SCRIPT }} />
        <script id="google-ads" dangerouslySetInnerHTML={{ __html: GOOGLE_ADS_SCRIPT }} />
        <script id="meta-pixel" dangerouslySetInnerHTML={{ __html: META_PIXEL_SCRIPT }} />
        <script id="gtm-head" dangerouslySetInnerHTML={{ __html: GTM_HEAD_SCRIPT }} />
        <script id="ms-clarity" dangerouslySetInnerHTML={{ __html: CLARITY_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-TC7FD6LM"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=757694619908324&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    import("../lib/utm").then(({ captureUtmsFromUrl }) => {
      captureUtmsFromUrl();
    });
    const unsub = router.subscribe("onResolved", () => {
      import("../lib/utm").then(({ captureUtmsFromUrl }) => {
        captureUtmsFromUrl();
      });
    });
    return () => unsub();
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
