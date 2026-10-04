// Where the refresh token lives in localStorage. Its own module so the public landing page can
// check "is someone signed in" without pulling the auth provider and API client into its bundle.
export const REFRESH_TOKEN_KEY = "schultask.refreshToken";
