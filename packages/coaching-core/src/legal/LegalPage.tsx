import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Container from "../components/Container.tsx";

// The source documents are scanned (image-only, no text layer) -- there's no
// accurate way to turn them into reflowed HTML, and a scan is what's legally
// authoritative anyway. So we show the actual PDF via the browser's native
// viewer rather than transcribing it.
const PDF_PATH = {
  aszf: "/legal/aszf.pdf",
  privacy: "/legal/adatkezelesi-tajekoztato.pdf",
} as const;

// Standalone top-level route (like AcceptInvitePage/ForgotPasswordPage), not
// composed into PublicSite -- the booking form checkbox and the footer open
// these in a new tab, so they deliberately don't share PublicSite's
// scroll-spy header/nav, which assumes it's mounted alongside the sections
// it highlights.
export default function LegalPage({
  page,
}: {
  page: "aszf" | "privacy";
}): ReactElement {
  const { t } = useTranslation();
  const pdfPath = PDF_PATH[page];

  return (
    <main className="flex min-h-screen flex-col bg-bg py-10">
      <Container className="max-w-4xl flex min-h-0 flex-1 flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <div>
            <Link to="/" className="text-sm text-accent hover:underline">
              {t("legal.backToHome")}
            </Link>
            <h1 className="serif mt-2 text-[28px] text-ink">
              {t(`legal.${page}.title`)}
            </h1>
          </div>
          {/* Required regardless of whether the inline viewer renders: consumer-protection
              law requires terms/privacy docs to be available in a downloadable, printable
              form, and this is also the fallback for browsers/webviews with no PDF viewer. */}
          <a
            href={pdfPath}
            download
            className="mb-1 shrink-0 text-sm text-accent hover:underline"
          >
            {t("legal.download")}
          </a>
        </div>
        <div className="mt-6 min-h-0 flex-1 overflow-hidden rounded-xl border border-line bg-bg-card">
          <iframe
            src={pdfPath}
            title={t(`legal.${page}.title`)}
            className="h-[80vh] w-full"
          />
        </div>
      </Container>
    </main>
  );
}
