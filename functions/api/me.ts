// Who is signed in, and can they use the app right now?
import { Env, access, currentUser, json } from "../../server/lib";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const u = await currentUser(env, request);
  if (!u) return json({ signedIn: false });
  return json({
    signedIn: true,
    user: { email: u.email, name: u.name, picture: u.picture, agencyName: u.agency_name, agencyLogo: u.agency_logo },
    access: access(u),
    trialEnds: u.trial_ends,
  });
};
