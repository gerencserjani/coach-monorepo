import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { server } from "../test/server";
import EventTypesPage from "./EventTypesPage";
import type { EventType } from "../api/models";

const API_URL = import.meta.env.VITE_API_URL;

const existingGoogleMeetEventType: EventType = {
  id: "a",
  coachId: "coach-1",
  title: "Konzultáció",
  description: null,
  durationMinutes: 30,
  locations: ["GOOGLE_MEET"],
  price: 0,
  position: 0,
  isActive: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <EventTypesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const warningText =
  "Nincs összekötve Google-fiók, úgyhogy a Google Meet helyszínnel jelenleg senki nem tud foglalni.";

// The warning <p> also contains a nested <Link>, so its own textContent
// includes the link label too -- match on a substring of the paragraph
// rather than requiring an exact (whole-node) match.
function findWarning() {
  return screen.findByText(
    (_, node) =>
      node?.tagName === "P" && (node.textContent ?? "").includes(warningText),
  );
}

function queryWarning() {
  return screen.queryByText(
    (_, node) =>
      node?.tagName === "P" && (node.textContent ?? "").includes(warningText),
  );
}

describe("EventTypesPage Google Meet connection warning", () => {
  it("defaults a new event type to PHONE (not GOOGLE_MEET) and disables the GOOGLE_MEET checkbox when not connected", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API_URL}/event-types/mine`, () => HttpResponse.json([])),
      http.get(`${API_URL}/admin/google/status`, () =>
        HttpResponse.json({ connected: false }),
      ),
    );

    renderPage();
    await user.click(
      await screen.findByRole("button", { name: "Új szolgáltatás" }),
    );

    const googleMeetCheckbox = await screen.findByRole("checkbox", {
      name: "Google Meet",
    });
    expect(googleMeetCheckbox).toBeDisabled();
    expect(googleMeetCheckbox).not.toBeChecked();
    expect(
      await screen.findByRole("checkbox", { name: "Telefon" }),
    ).toBeChecked();
    // Not selected, so nothing to warn about yet.
    expect(queryWarning()).not.toBeInTheDocument();

    // Disabled -- clicking it must not add the location.
    await user.click(googleMeetCheckbox);
    expect(googleMeetCheckbox).not.toBeChecked();
  });

  it("does not warn or disable anything once Google Calendar is connected", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API_URL}/event-types/mine`, () =>
        HttpResponse.json([existingGoogleMeetEventType]),
      ),
      http.get(`${API_URL}/admin/google/status`, () =>
        HttpResponse.json({
          connected: true,
          connectedEmail: "coach@example.com",
        }),
      ),
    );

    renderPage();
    await user.click(await screen.findByText("Szerkesztés"));

    expect(
      await screen.findByRole("checkbox", { name: "Google Meet" }),
    ).not.toBeDisabled();
    expect(queryWarning()).not.toBeInTheDocument();
  });

  it("warns but still allows removing GOOGLE_MEET when editing an event type that already offers it", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API_URL}/event-types/mine`, () =>
        HttpResponse.json([existingGoogleMeetEventType]),
      ),
      http.get(`${API_URL}/admin/google/status`, () =>
        HttpResponse.json({ connected: false }),
      ),
    );

    renderPage();
    await user.click(await screen.findByText("Szerkesztés"));

    const googleMeetCheckbox = await screen.findByRole("checkbox", {
      name: "Google Meet",
    });
    expect(googleMeetCheckbox).toBeChecked();
    expect(googleMeetCheckbox).not.toBeDisabled();
    expect(await findWarning()).toBeInTheDocument();

    // Already-offered GOOGLE_MEET can still be removed, even disconnected.
    await user.click(googleMeetCheckbox);
    expect(googleMeetCheckbox).not.toBeChecked();
    expect(queryWarning()).not.toBeInTheDocument();
  });
});
