
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { fetchCurrentUserFromBackend } from '../../services/api.service'

type UserProfile = {
  id: string
  email?: string | null
  displayName?: string | null
  avatarPath?: string | null
}

type AuthContextValue = {
  user: User | null
  profile: UserProfile | null
  isLoading: boolean
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const userRef = useRef<User | null>(null)
  const authVersion = useRef(0)
  const profileRequest = useRef(0)

  const refreshProfile = async () => {
    const expectedUserId = userRef.current?.id
    if (!expectedUserId) throw new Error('You must be signed in to load your profile')
    const version = authVersion.current
    const request = ++profileRequest.current
    const backendUser = await fetchCurrentUserFromBackend()
    if (
      userRef.current?.id === expectedUserId &&
      authVersion.current === version &&
      profileRequest.current === request
    ) {
      setProfile(backendUser)
    }
  }

  useEffect(() => {
    let active = true

    const loadProfile = (authUser: User, version: number) => {
      // Start after the auth callback returns; Supabase warns against awaiting
      // other Supabase calls from inside onAuthStateChange.
      void Promise.resolve()
        .then(() => fetchCurrentUserFromBackend())
        .then((backendUser) => {
          if (active && authVersion.current === version && userRef.current?.id === authUser.id) {
            setProfile(backendUser)
          }
        })
        .catch((error) => {
          if (active && authVersion.current === version) {
            console.error('Failed to load user profile:', error)
          }
        })
        .finally(() => {
          if (active && authVersion.current === version) setIsLoading(false)
        })
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user ?? null
      const version = ++authVersion.current
      profileRequest.current += 1
      userRef.current = authUser

      setUser(authUser)

      if (!authUser) {
        setProfile(null)
        setIsLoading(false)
        return
      }

      setProfile(null)
      setIsLoading(true)

      loadProfile(authUser, version)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, profile, isLoading, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }

  return context
}
