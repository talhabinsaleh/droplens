// Report branding: agency name and logo URL.
import { Env, currentUser, json } from "../../server/lib";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const u = await currentUser(env, request);
  if (!u) return json({ ok: false, error: "Please sign in." }, 401);
  const body = (await request.json().catch(() => ({}))) as { agencyName?: string; agencyLogo?: string };
  const name = String(body.agencyName ?? "").trim().slice(0, 80) || null;
  let logo = String(body.agencyLogo ?? "").trim().slice(0, 500) || null;
  if (logo && !/^https:\/\//.test(logo)) logo = null;
  await env.DB.prepare("UPDATE users SET agency_name = ?, agency_logo = ? WHERE id = ?").bind(name, logo, u.id).run();
  return json({ ok: true });
};
