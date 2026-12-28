// C. Gorski  12/28/26:  PR#5: Added LoginPage with Google sign-in link
// // Owner: auth & roles workstream.
export function LoginPage() {
  // TODO: "Sign in with Google/GitHub" button that starts the OAuth flow
  return <main><h1>Sign in</h1><a href="/auth/google">Sign in with Google</a></main>;
}
