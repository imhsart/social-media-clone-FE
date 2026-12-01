import { useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner";
import PostCard from "../components/PostCard";
import useSavedPosts from "../hooks/useSavedPosts";


const SavedPosts = () => {
  const { items, page, hasMore, status, error, load } = useSavedPosts()
  const sentinelRef = useRef(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const canLoadMore = hasMore && status === "succeeded"

  //initial fetch (page 1)
  useEffect(() => {
    load()
  }, [load])

  //infinite scrolling
  useEffect(() => {
    const node = sentinelRef.current
    if(!node || !canLoadMore) return 

    const observer = new IntersectionObserver(
      ([entry]) => {
        if(entry.isIntersecting){
          load(page + 1)
        }
      }, { rootMargin: "300px"}
    )
    observer.observe(node)

    return () => observer.disconnect()
  }, [canLoadMore, page, load])

  const isInitialLoad = items.length === 0 && (status === "idle" || status === "loading")
  const isEmpty = items.length === 0 && status === "succeeded"
  const initialFailed = items.length === 0 && status === "failed"

  return (
    <div
      className="mx-auto w-full min-h-[calc(100vh-8rem)] md:min-h-[calc(100vh-5.5rem)] border-x border-line"
      style={{ maxWidth: "max(20rem, min(36rem, calc(100vh - 20rem)))" }}
    >
      <header className="sticky top-16 md:top-20 z-10 h-12 flex items-center gap-3 bg-bg/95 px-4 backdrop-blur border-b border-line">
        <Bookmark size={18} className="text-accent" />
        <h3 className="font-semibold text-text-primary">Saved</h3>
      </header>

      {isInitialLoad ? (
        <div className="flex justify-center py-10 text-accent"><LoadingSpinner size="lg" /></div>
      ) : initialFailed ? (
        <div className="flex flex-col items-center gap-3 py-10 text-text-secondary">
          <p className="text-sm">{error || "Couldn't load saved posts."}</p>
          <button onClick={() => load()} className="cursor-pointer text-sm text-accent hover:underline">
            Try again
          </button>
        </div>
      ) : isEmpty ? (
         <div className="flex flex-col items-center gap-2 py-10 text-text-secondary">
            <Bookmark size={32} strokeWidth={1.5} />
            <p className="text-sm">No saved posts yet.</p>
          </div>
      ) : (
        <div className="px-3 pt-6 sm:px-4">
          <div className="flex flex-col gap-6">
            {items.map(post => (
              <PostCard
                key={post._id}
                post={post}
                isMenuOpen={openMenuId === post._id}
                onMenuOpenChange={(open) => setOpenMenuId(open ? post._id : null)}
              />
            ))}
          </div>
          <div ref={sentinelRef} className="flex justify-center py-2">
            {status === "loading" && <LoadingSpinner size="sm" className="text-accent" />}
            {status === "failed" && (
              <button onClick={() => load(page + 1)} className="cursor-pointer text-sm text-accent hover:underline">
                Couldn't load more. Tap to retry.
              </button>
            )}
          </div> 
        </div>
      )}
    </div>
  )
}

export default SavedPosts