import { useEffect, useRef, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import LoadingSpinner from "../components/LoadingSpinner"
import PostCard from "../components/PostCard"
import usePostsSource from "../hooks/usePostsSource"
import { useSelector } from "react-redux"


const ViewPosts = () => {
  const { userId, postId } = useParams()
  const navigate = useNavigate()
  const myId = useSelector(state => state.user.data.userId)
  const isOwn = myId === userId
  const { items, page, hasMore, status, error, isPrivate, load } = usePostsSource(userId)
  const targetRef = useRef(null)
  const hasScrolled = useRef(false)
  const sentinelRef = useRef(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const found = items.some(p => p._id === postId)
  const notFound = status === "succeeded" && !hasMore && !found
  const canLoadMore = hasMore && status === "succeeded"

  //inital fetch
  useEffect(() => {
    if(status === "idle") load()
  }, [load, status])

  //reset scroll tracking when the selected post changes
  useEffect(() => {
    hasScrolled.current = false
  }, [postId])

  //open the feed scrolled to the selected post
  useEffect(() => {
    if(hasScrolled.current || items.length === 0) return

    if(targetRef.current){
      targetRef.current.scrollIntoView({ block: "start" })
      hasScrolled.current = true
    }else if(hasMore && status === "succeeded"){
      load(page+1)
    }
  }, [items.length, postId, hasMore, status, page, load])

  //infinite scrolling
  useEffect(() => {
    const node = sentinelRef.current
    if(!node || !canLoadMore) return

    const observer = new IntersectionObserver(
        ([entry]) => {
          if(entry.isIntersecting){
            load(page+1)
          }
        }, { rootMargin: "300px" }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [canLoadMore, page, load])

  const goBack = () => {
    if(isOwn){
      navigate("/profile")
    }
    else{
      navigate(`/user/${userId}`)
    }
  }

  return (
    <div 
      className="mx-auto w-full min-h-[calc(100vh-8rem)] md:min-h-[calc(100vh-5.5rem)] border-x border-line"
      style={{ maxWidth: "max(20rem, min(36rem, calc(100vh - 20rem)))" }}
    >
      <header className="sticky top-16 md:top-20 z-10 h-12 flex items-center gap-3 bg-bg/95 px-4 backdrop-blur border-b border-line">
        <button onClick={goBack} aria-label="Go back" className="cursor-pointer text-text-primary">
          <ArrowLeft size={20} />
        </button>
        <h3 className="font-semibold text-text-primary">Posts</h3>
      </header>
      {isPrivate ? (
        <p className="py-10 text-center text-sm text-text-secondary">
          This account is private.
        </p>
      ) : notFound ? (
        <p className="py-10 text-center text-sm text-text-secondary">Post not found.</p>
      ) : (
        <div className="px-3 pt-6 sm:px-4">
          <div className="flex flex-col gap-6"> 
            {items.map(post => (
              <PostCard 
                key={post._id} 
                post={post} 
                ref={post._id === postId ? targetRef : null} 
                isMenuOpen={openMenuId === post._id}
                onMenuOpenChange={(open) => setOpenMenuId(open ? post._id : null)}
              />
            ))}
          </div>

          <div ref={sentinelRef} className="flex justify-center py-2">
            {status === "loading" && (
              <LoadingSpinner size="sm" className="text-accent" />
            )}

            {status === "failed" && (
              <div className="flex flex-col items-center gap-2 text-text-secondary">
                <p className="text-sm">
                  {error || "Couldn't load posts."}
                </p>
                <button
                  onClick={() => load(items.length === 0 ? 1 : page+1)}
                  className="text-sm text-accent hover:underline cursor-pointer"
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        </div>
      )}   
    </div>
  )
}

export default ViewPosts