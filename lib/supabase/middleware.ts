import { type CookieOptions, createServerClient } from "@supabase/ssr";
import { after, NextResponse, type NextRequest } from "next/server";
import { invalidRefreshSession, sessionCookieNames } from "@/lib/auth-session";
export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Isolated UI fixtures are never reachable in a production build.
  if (path === "/test-fixtures" || path.startsWith("/test-fixtures/")) {
    if (process.env.NODE_ENV === "development" && process.env.SONGAPP_E2E_FIXTURES === "1")
      return NextResponse.next();
    return new NextResponse(null, { status: 404 });
  }
  // These handlers validate JWT/role themselves and can persist their own cookies.
  if (/^\/api\/meetings\/[0-9a-f-]{36}\/live$/i.test(path) && ["GET", "PATCH"].includes(request.method))
    return NextResponse.next();
  if (path === "/manifest.webmanifest") return NextResponse.next();
  // Public, static diagnostic content: no song data or account access.
  if (path === "/projection-test" || path === "/downloads/SongApp-Proiectie-Windows.zip")
    return NextResponse.next();
  if (path === "/biblioteca" || path.startsWith("/biblioteca/")) return NextResponse.next();
  if (path === "/pdf.worker-5.4.296.min.mjs" || path === "/notifications-sw.js") return NextResponse.next();
  if (
    (path === "/api/songs/search" || /^\/api\/songs\/[0-9a-f-]{36}\/schedule$/i.test(path)) &&
    request.method === "GET"
  )
    return NextResponse.next();
  if (path.startsWith("/_next/") || path === "/favicon.ico" || path.startsWith("/api/public-program/"))
    return NextResponse.next();
  const publicEntry =
    path === "/login" ||
    path === "/" ||
    path === "/vizitator" ||
    path === "/forgot-password" ||
    path === "/reset-password";
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!,
    pending = new Map<string, { name: string; value: string; options?: CookieOptions }>();
  function applyCookies() {
    response = NextResponse.next({ request });
    for (const cookie of pending.values()) response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  function finish(result: NextResponse = response) {
    if (result !== response)
      for (const cookie of pending.values()) result.cookies.set(cookie.name, cookie.value, cookie.options);
    if (pending.size) result.headers.set("Cache-Control", "private, no-store");
    return result;
  }
  const originalCookies = sessionCookieNames(request.cookies.getAll(), url);
  const supabase = createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookies) {
        for (const c of cookies) {
          request.cookies.set(c.name, c.value);
          pending.set(c.name, c);
        }
        applyCookies();
      },
    },
  });
  // Paginile publice nu așteaptă verificarea sesiunii. Pagina însăși detectează
  // separat dacă vizitatorul autentificat are drept de editare.
  const prefetch =
    request.headers.has("next-router-prefetch") || request.headers.get("purpose") === "prefetch";
  if (path.startsWith("/program/")) {
    if (request.method === "GET" && !prefetch) {
      let slug = "";
      try {
        slug = decodeURIComponent(path.split("/")[2] || "");
      } catch {}
      if (slug && slug.length < 201) {
        after(async () => {
          try {
            const { error } = await supabase.rpc("record_public_view_v48", {
              p_slug: slug,
              p_event: "public.view",
            });
            if (error) console.warn("Public access audit unavailable");
          } catch {
            console.warn("Public access audit unavailable");
          }
        });
      }
    }
    return finish();
  }
  if (path.startsWith("/wishlist/")) return finish();
  // Refresh before private rendering. Server Components cannot clear stale cookies.
  let user;
  let authError: unknown;
  try {
    const result = await supabase.auth.getClaims();
    user = result.data?.claims;
    authError = result.error;
  } catch (error) {
    authError = error;
  }
  if (invalidRefreshSession(authError)) {
    for (const name of originalCookies) {
      request.cookies.delete(name);
      pending.set(name, {
        name,
        value: "",
        options: { path: "/", maxAge: 0, expires: new Date(0), sameSite: "lax" },
      });
    }
    applyCookies();
    user = null;
  }
  // Pagina de bun venit rămâne publică, dar curăță o singură dată cookie-urile
  // unei sesiuni expirate ca să nu repete refresh_token_not_found la fiecare render.
  if (publicEntry) return finish();
  if (!user)
    return finish(
      path.startsWith("/api/")
        ? NextResponse.json({ error: "Autentificare necesară." }, { status: 401 })
        : NextResponse.redirect(
            new URL(invalidRefreshSession(authError) ? "/login?session=expired" : "/login", request.url),
          ),
    );
  if (prefetch) return finish();
  // Page layouts and route handlers enforce active profiles. Navigation telemetry
  // never substitutes for authorization and never blocks the response.
  if (!path.startsWith("/api/"))
    after(async () => {
      try {
        const { error } = await supabase.rpc("record_navigation_v114", {
          p_path: path,
          p_query: path === "/songs" ? request.nextUrl.searchParams.get("q") : null,
        });
        if (error) console.warn("Navigation audit unavailable");
      } catch {
        console.warn("Navigation audit unavailable");
      }
    });
  return finish();
}
