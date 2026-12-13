import { createServerClient } from "@/lib/supabase/server";

export async function GET(): Promise<Response> {
  try {
    const { error } = await createServerClient()
      .from("documents")
      .select("id", { count: "exact", head: true });

    if (error) throw new Error(error.message);

    return Response.json({ status: "ok", db: "connected" });
  } catch (err) {
    // Public endpoint: say only that it is down; the reason goes to the server log.
    console.error("health check failed:", err);
    return Response.json({ status: "error", db: "disconnected" }, { status: 503 });
  }
}
