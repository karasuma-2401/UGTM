const cookieName = 'ugtm_campus_visitor_v2';

function sessionVisitorId(): string {
  const stored = document.cookie
    .split('; ')
    .find((part) => part.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  if (stored && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(stored)) return stored;

  const id = crypto.randomUUID();
  // A session cookie shares the browser session across tabs. Public presence IDs
  // are minted separately by the server and expire with the presence lease.
  document.cookie = `${cookieName}=${id}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  return id;
}

export async function getCampusVisitorId(): Promise<string> {
  try {
    localStorage.removeItem('ugtm_campus_visitor');
  } catch {
    // Storage can be disabled independently of cookies.
  }
  try {
    // Serialize simultaneous first visits so two new tabs select one session ID.
    if (navigator.locks) return await navigator.locks.request(cookieName, sessionVisitorId);
    return sessionVisitorId();
  } catch {
    return crypto.randomUUID();
  }
}
