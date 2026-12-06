import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'

/** Loads a list endpoint and exposes loading / error states and a reload function. A null endpoint loads nothing. */
export function useList(endpoint) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(!!endpoint)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    if (!endpoint) return
    try {
      const res = await api(endpoint)
      setData(res.data)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [endpoint])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, reload }
}
