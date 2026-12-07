import { cookies } from "next/headers";
export async function GET() {
  if (process.env.NODE_ENV !== "development" || process.env.SONGAPP_E2E_FIXTURES !== "1")
    return new Response(null, { status: 404 });
  const jar = await cookies();
  if (jar.get("songapp_test_session")?.value !== "editor") return new Response(null, { status: 403 });
  return Response.json(
    { version: jar.get("songapp_test_revision")?.value || "0" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
