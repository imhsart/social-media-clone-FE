import { useCallback, useState, useEffect } from "react";
import axios from "axios";

const usePagedUsers = (url) => {
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState("loading")
  const [isPrivate, setIsPrivate] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load(){
      setStatus("loading")
      try{
        const res = await axios.get(url, {
          params: { page },
          withCredentials: true,
          signal: controller.signal
        })
        setUsers(prev => {
          const seen = new Set(prev.map(u => u._id))
          return [...prev, ...res.data.data.filter(u => !seen.has(u._id))]
        })
        setHasMore(res.data.hasMore)
        setIsPrivate(false)
        setStatus("succeeded")
      }
      catch(error){
        if(axios.isCancel(error)) return
        setIsPrivate(error?.response?.status === 403)
        setHasMore(false)
        setStatus("failed")
      }
    }
    load()

    return () => controller.abort()
  }, [url, page, attempt])

  const loadMore = useCallback(() => setPage(p => p + 1), [])
  const retry = useCallback(() => setAttempt(a => a + 1), [])

  return { users, hasMore, status, isPrivate, loadMore, retry }
}

export default usePagedUsers