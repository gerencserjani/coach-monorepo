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
  it("warns in the form when GOOGLE_MEET is selected but Google Calendar isn't connected", async () => {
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

    // New event types default to GOOGLE_MEET, so the warning shows immediately.
    expect(await findWarning()).toBeInTheDocument();
  });

  it("does not warn once Google Calendar is connected", async () => {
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

    expect(await screen.findByLabelText("Cím")).toBeInTheDocument();
    expect(queryWarning()).not.toBeInTheDocument();
  });

  it("warns when editing an existing event type that already offers GOOGLE_MEET", async () => {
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

    expect(await findWarning()).toBeInTheDocument();
  });
});
