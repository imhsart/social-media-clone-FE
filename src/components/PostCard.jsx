import { useRef, useState } from "react"
import { useDispatch } from "react-redux"
import { Heart, MessageCircle, Bookmark } from "lucide-react"
import axios from "axios"
import { Link } from "react-router-dom"
import toast from "react-hot-toast"
import defaultDp from "../assets/default_profile_picture.png"
import DefaultPost from "../assets/default_post.png"
import PostMenu from "./PostMenu"
import LikesModal from "./LikesModal"
import { postUpdated, postCommentsChanged } from "../redux/slices/PostsSlice"
import { viewedPostUpdated, viewedPostCommentsChanged } from "../redux/slices/viewedProfileSlice"
import CommentsSheet from "./CommentsSheet"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const getPoster = (url) => url?.replace(/\.[^./]+$/, ".jpg")

const formatCount = (n=0) => {
  if(n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  if(n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return String(n)
}

const renderCaption = (caption) => {
  return caption.split(/(#\w+)/g).map((part, i) => 
    i % 2 === 1
      ? <span key={i} className="text-accent">{part}</span>
      : part
  )
}

const ActionButton = ({ icon: Icon, label, count, active = false, activeClass = "", onClick, onCountClick }) => {
  return (
    <div className={`flex items-center gap-1.5 text-sm ${active ? activeClass : "text-text-secondary"}`}> 
      <button 
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        className="cursor-pointer transition-colors hover:text-text-primary"
      >
        <Icon size={20} strokeWidth={1.75} fill={active ? "currentColor": "none"} />
      </button>

    {count > 0 && (
      <button
        onClick={onCountClick ?? onClick}
        className="cursor-pointer tabular-nums transition-colors hover:text-text-primary"
      >
        {formatCount(count)}
      </button>
    )}
   </div>
  )
}

const PostCard = ({ post, ref, isMenuOpen = false, onMenuOpenChange }) => {
  const dispatch = useDispatch()
  const [showLikes, setShowLikes] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const { authorId: author, media } = post
  const isVideo = media?.resourceType === "video"
  const hasMedia = Boolean(media?.url)
  const profilePath = post.isOwnPost ? "/profile" : `/user/${author._id}`

  //to allow one in-flight request at a time
  const isPending = useRef(false)

  //update self's post or other user posts data, depending on isOwnPost flag
  const syncPost = (next) => {
    dispatch(post.isOwnPost ? postUpdated(next) : viewedPostUpdated(next))
  }

  async function handleLike(){
    if(isPending.current) return
    isPending.current = true

    const nextLiked = !post.isLikedBySelf
    //optimistic update
    syncPost({
      ...post,
      isLikedBySelf: nextLiked,
      likesCount: Math.max(post.likesCount + (nextLiked ? 1 : -1), 0)
    })
    try{
      const response = await axios.post(`${backendUrl}/post/${post._id}/like`, {}, {withCredentials: true})
      const { likesCount, isLikedBySelf } = response.data.data
      syncPost({ ...post, likesCount, isLikedBySelf })
      toast.success(response.data.message)
    }
    catch(error){
      syncPost(post)
      toast.error(error?.response?.data?.message || "Couldn't update likes.", { id: "like-error"})
    }
    finally{
      isPending.current = false
    }
  }

  const adjustCommentCount = (delta) => {
    const payload = { postId: post._id, delta }
    dispatch(post.isOwnPost ? postCommentsChanged(payload) : viewedPostCommentsChanged(payload))
  }

  async function handleSave(){
    if(isPending.current) return
    isPending.current = true

    syncPost({ ...post, isSavedBySelf: !post.isSavedBySelf })
    try{
      const response = await axios.post(`${backendUrl}/post/${post._id}/save`, {}, {withCredentials: true})
      syncPost({ ...post, isSavedBySelf: response.data.data.isSavedBySelf })
      toast.success(response.data.message)
    }
    catch(error){
      syncPost(post)
      toast.error(error?.response?.data?.message || "Couldn't update saved posts.", { id: "save-error" })
    }
    finally{
      isPending.current = false
    }
  }


  return (
    <article
      ref={ref}
      className="scroll-mt-32 md:scroll-mt-36 overflow-hidden rounded-2xl bg-surface font-mono text-text-primary"
    >
      <header className="flex items-center gap-3 px-4 py-3">  
        <Link to={profilePath} className="flex min-w-0 items-center gap-3">
        <img 
          src={author.displayPicture || defaultDp}
          alt={`${author.username}'s profile picture`}
          className="h-8 w-8 shrink-0 rounded-full object-cover"
          />
        <span className="truncate text-sm font-medium text-text-primary hover:underline">
          {author.username}
        </span>
        </Link>
        { post.isOwnPost && (
          <div className="ml-auto text-text-secondary">
            <PostMenu post={post} isOpen={isMenuOpen} onOpenChange={onMenuOpenChange} /> 
          </div>
        )}
      </header>

      {hasMedia ? (
        <div className="aspect-square bg-bg">
          {isVideo ? (
            <video
            src={media.url}
            poster={getPoster(media.url)}
            controls
            playsInline
            preload="none"
            className="h-full w-full bg-black object-contain"
            />
          ) : (
            <img 
            src={post.media?.url || DefaultPost}
            alt="post"
            className="h-full w-full object-cover"
            />
          )}
        </div>
      ) : post.caption && (
        <p className="whitespace-pre-wrap break-words px-4 pb-4 pt-1 text-base text-text-primary">
          {renderCaption(post.caption)}
          {post.isEdited && <span className="ml-2 text-xs text-text-secondary">(edited)</span>}
        </p>
      )}
      <footer className="px-4 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <ActionButton
              icon={Heart}
              label={post.isLikedBySelf ? "Unlike post" : "Like post"}
              count={post.likesCount}
              active={post.isLikedBySelf}
              activeClass="text-accent"
              onClick={handleLike}
              onCountClick={() => post.likesCount > 0 && setShowLikes(true)}
              />
            <ActionButton
              icon={MessageCircle}
              label="View comments"
              count={post.commentsCount}
              onClick={() => setShowComments(true)}
              />
          </div>
          <ActionButton
            icon={Bookmark}
            label={post.isSavedBySelf ? "Remove from saved" : "Save post"}
            active={post.isSavedBySelf}
            activeClass="text-cream"
            onClick={handleSave}
          />
        </div>
        {hasMedia && post.caption && (
          <p className="mt-3 whitespace-pre-wrap break-words text-sm text-text-primary/90">
            <span className="mr-2 font-semibold text-text-primary">{author.username}</span>
            {renderCaption(post.caption)}
            {post.isEdited && <span className="ml-2 text-xs text-text-secondary">(edited)</span>}
          </p>
        )}
      </footer>
      {showLikes && <LikesModal postId={post._id} onClose={() => setShowLikes(false)} />}
      {showComments && <CommentsSheet postId={post._id} isPostOwner={post.isOwnPost} onClose={() => setShowComments(false)} onCountChange={adjustCommentCount} />}
    </article>
  )
}

export default PostCard