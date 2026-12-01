import { useEffect, useState } from "react";
import axios from "axios";
import useDebounce from "./useDebounce"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const useUserSearch = (query) => {
  const [results, setResults] = useState([])
  const [status, setStatus] = useState("idle")

  const trimmed = query.trim()
  const debounced = useDebounce(trimmed, 300)
  const isTyping = trimmed !== debounced

  useEffect(() => {
    if(!debounced){
      setResults([])
      setStatus("idle")
      return
    }

    const controller = new AbortController()
    async function search(){
      setStatus("loading")
      try{
        const res = await axios.get(`${backendUrl}/auth/search`, {
          params: { q: debounced },
          withCredentials: true,
          signal: controller.signal
        })
        setResults(res.data.data)
        setStatus("succeeded")
      }
      catch(error){
        if(axios.isCancel(error)) return
        setStatus("failed")
      }
    }

    search()

    return () => controller.abort()
  }, [debounced])

  return { results, status, isLoading: isTyping || status === "loading", hasQuery: trimmed.length > 0 }
}

export default useUserSearch