/** Where to go after signing in. Only same-site paths are followed. */
export function afterSignIn(role: string): string {
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  if (redirect && /^\/(?![\/\\])[\w\-\/?=&%.]*$/.test(redirect)) return redirect;
  return ["moderator", "finance_admin", "tournament_manager", "super_admin"].includes(role)
    ? "/admin"
    : "/tournaments";
}
