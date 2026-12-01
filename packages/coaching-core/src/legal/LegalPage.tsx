import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Container from "../components/Container.tsx";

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

  return (
    <main className="min-h-screen bg-bg py-16">
      <Container className="max-w-2xl">
        <Link to="/" className="text-sm text-accent hover:underline">
          {t("legal.backToHome")}
        </Link>
        <h1 className="serif mt-6 text-[28px] text-ink">
          {t(`legal.${page}.title`)}
        </h1>
        <p className="mt-4 whitespace-pre-line text-sm text-ink-soft">
          {t(`legal.${page}.placeholder`)}
        </p>
      </Container>
    </main>
  );
}
