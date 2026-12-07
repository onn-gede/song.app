import { projectionPdfFixture } from "@/tests/fixtures/projection-pdf";
export function GET() {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1")
    return new Response(null, { status: 404 });
  return new Response(projectionPdfFixture(), {
    headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" },
  });
}
