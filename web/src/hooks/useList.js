import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'

/**
 * Loads a list endpoint and exposes loading / error states and a reload function. A null endpoint loads nothing.
 * Paginated endpoints also give `meta` (Laravel paginator) and `compteurs` (counts per filter).
 */
export function useList(endpoint) {
  const [res, setRes] = useState(null)
  const [loading, setLoading] = useState(!!endpoint)
  const [error, setError] = useState(null)
  const derniere = useRef(0) // only the latest request may update state (fast typing in a search box)

  const reload = useCallback(async () => {
    if (!endpoint) return
    const numero = ++derniere.current
    try {
      const r = await api(endpoint)
      if (numero !== derniere.current) return
      setRes(r)
      setError(null)
    } catch (e) {
      if (numero === derniere.current) setError(e.message)
    } finally {
      if (numero === derniere.current) setLoading(false)
    }
  }, [endpoint])

  useEffect(() => {
    reload()
  }, [reload])

  return { data: res?.data ?? [], meta: res?.meta, compteurs: res?.compteurs, loading, error, reload }
}
