import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
  connectRealtime,
  disconnectRealtime,
  joinWorkspace,
  leaveWorkspace,
} from '../services/realtime.service'

export function useRealtime(
  workspaceId: string | null | undefined,
  enabled = true,
  userId?: string,
) {
  useEffect(() => {
    if (!enabled) return

    let mounted = true
    let joinedWorkspaceId: string | null = null

    const connect = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!mounted || !session?.access_token) return

        await connectRealtime(userId)

        if (!mounted) return

        if (workspaceId) {
          joinWorkspace(workspaceId)
          joinedWorkspaceId = workspaceId
          console.log('Joined Nexora workspace:', workspaceId)
        }

      } catch (error) {
        console.error('Nexora realtime initialization failed:', error)
      }
    }

    void connect()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        disconnectRealtime()
        joinedWorkspaceId = null
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void connect()
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()

      if (joinedWorkspaceId) {
        leaveWorkspace(joinedWorkspaceId)
      }
    }
  }, [enabled, userId, workspaceId])
}
