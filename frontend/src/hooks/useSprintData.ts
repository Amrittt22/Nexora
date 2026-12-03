
import { useCallback, useEffect, useState } from 'react'
import {
  fetchSprints,
  type Sprint,
} from '../services/sprint.service'

export function useSprintData(projectId?: string) {
  const [sprints, setSprints] = useState<Sprint[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1)
  }, [])

  useEffect(() => {
    setSprints([])
    setError(null)
  }, [projectId])

  useEffect(() => {
    if (!projectId) {
      setSprints([])
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const result = await fetchSprints(projectId!)

        if (!cancelled) {
          setSprints(result)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Could not load sprints',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [projectId, refreshKey])

  return {
    sprints,
    loading,
    error,
    refresh,
  }
}
