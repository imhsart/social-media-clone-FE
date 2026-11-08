import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Modal from "./Modal";
import UserListItem from "./UserListItem";
import LoadingSpinner from "./LoadingSpinner";
const backendUrl = import.meta.env.VITE_BACKEND_URL

const LikesModal = ({ postId, onClose }) => {
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState("loading")
  const sentinelRef = useRef(null)


  useEffect(() => {
    const controller = new AbortController()

    async function loadLikes(){
      setStatus("loading")
      try{
        const res = await axios.get(`${backendUrl}/post/liked-user/${postId}`, {
          params: { page },
          withCredentials: true,
          signal: controller.signal
        })
        setUsers(prev => {
          const seen = new Set(prev.map(u => u._id))
          return  [...prev, ...res.data.data.filter(u => !seen.has(u._id))]
        })
        setHasMore(res.data.hasMore)
        setStatus("succeeded")
      }
      catch(error){
        if(axios.isCancel(error)) return
        setStatus("failed")
      }
    }
    loadLikes()
    
    return () => controller.abort()
  }, [postId, page, attempt])

  const canLoadMore = hasMore && status === "succeeded"

  useEffect(() => {
    const node = sentinelRef.current
    if(!node || !canLoadMore) return
    const observer = new IntersectionObserver(
      ([entry]) => { if(entry.isIntersecting) setPage(p => p+1) },
      {rootMargin: "100px"}
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [canLoadMore])


  return (
    <Modal title="Liked by" onClose={onClose}>
      <h2 className="mb-3 text-base font-semibold">Liked By</h2>
      <div className="-mx-2 max-h-[60vh] overflow-y-auto">
        {users.map(user => (
          <UserListItem key={user._id} user={user} onNavigate={onClose} />
        ))}
        {/* to do later: a follow button on each user? message button on already followed users */}
        {status === "succeeded" && users.length === 0 && (
          <p className="py-6 text-center text-sm text-text-secondary">No likes yet.</p>
        )}
        <div ref={sentinelRef} className="flex justify-center py-3">
          {status === "loading" && <LoadingSpinner size="sm" className="text-accent" />}
          {status === "failed" && (
            <button onClick={() => setAttempt(a => a+1)} className="cursor-pointer text-sm text-accent hover:underline">
              Couldn't load. Tap to retry.
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default LikesModal