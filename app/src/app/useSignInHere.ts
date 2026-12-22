import { useLocation } from 'react-router-dom'
import { signInPath } from './features'

/** For what needs an account: the sign-in page that brings the visitor back to this one. */
export function useSignInHere(): string {
  const { pathname, search } = useLocation()
  return signInPath(pathname + search)
}
