import { useEffect, useRef } from "react";
import Modal from "./Modal"
import UserListItem from "./UserListItem"
import LoadingSpinner from "./LoadingSpinner"
import usePagedUsers from "../hooks/usePagedUsers";

const UserListModal = ({ title, url, emptyText = "No users yet.", onClose }) => {
  const { users, hasMore, status, isPrivate, loadMore, retry } = usePagedUsers(url)
  const sentinelRef = useRef(null)
  const canLoadMore = hasMore && status === "succeeded"

  useEffect(() => {
    const node = sentinelRef.current
    if(!node || !canLoadMore) return
    const observer = new IntersectionObserver(([entry]) => {
      if(entry.isIntersecting) loadMore()
    }, { rootMargin: "100px" })

    observer.observe(node)
    
    return () => observer.disconnect()
  }, [canLoadMore, loadMore])

  return (
    <Modal title={title} onClose={onClose} sheet>
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="-mx-2 max-h-[60dvh] overflow-y-auto">
        {users.map(user => (
          <UserListItem key={user._id} user={user} onNavigate={onClose} showFollow replace />
        ))}
        {status === "succeeded" && users.length === 0 && (
          <p className="py-6 text-center text-sm text-text-secondary">{emptyText}</p>
        )}
        {isPrivate && (
          <p className="py-6 text-center text-sm text-text-secondary">This account is private.</p>
        )}
        <div
          ref={sentinelRef}
          className={`flex justify-center ${status === "succeeded" || isPrivate ? "h-2" : "py-3"}`}
        >
          {status === "loading" && <LoadingSpinner size="sm" className="text-accent" />}
          {status === "failed" && !isPrivate && (
            <button onClick={retry} className="cursor-pointer text-sm text-accent hover:underline">
              Couldn't load. Tap to retry.
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default UserListModal