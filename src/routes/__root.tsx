import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "tv | عالمك من القنوات" },
      { name: "description", content: "قنواتك في مكان واحد، مصممة للجوال والتلفزيون." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: import.meta.env.BASE_URL + "favicon.png", type: "image/png" },
      { rel: "manifest", href: import.meta.env.BASE_URL + "manifest.webmanifest" },
      { rel: "apple-touch-icon", href: import.meta.env.BASE_URL + "apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <div style={{ textAlign: "center" }}><h1>404</h1><Link to="/">الرئيسية</Link></div>
    </div>
  ),
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><Outlet /></QueryClientProvider>;
}
