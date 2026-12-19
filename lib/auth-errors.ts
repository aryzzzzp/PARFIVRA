type AuthLookupError = { name?: string; message?: string } | null

export function isAuthSessionMissing(error: AuthLookupError): boolean {
  return error?.name === 'AuthSessionMissingError' || error?.message === 'Auth session missing!'
}
