// C. Gorski  12/28/26:  PR#5: Added LoginPage with Google sign-in link
// C. Gorski  1/1/27:  PR#13: Fixed the sign-in link
// Owner: auth & roles workstream.
export function LoginPage() {
  return <main><h1>Sign in</h1><a href="/api/auth/google">Sign in with Google</a></main>;
}