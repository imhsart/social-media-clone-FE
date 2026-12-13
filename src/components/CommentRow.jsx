import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Heart } from "lucide-react";
import defaultDp from "../assets/default_profile_picture.png"
import timeAgo from "../utils/timeAgo";

const actionClass = "cursor-pointer text-xs text-text-secondary transition-colors hover:text-text-primary"

const CommentRow = ({ comment, isReply = false, parentAuthorId = null, isPostOwner = false, onReply, onLike, onEdit, onDelete, onNavigate }) => {
  const myId = useSelector(state => state.user.data?.userId)
  const { author, replyTo, isDeleted } = comment
  const profilePath = author ? (author._id === myId ? "/profile" : `/user/${author._id}`) : null
  const showMention = isReply && replyTo && replyTo._id !== parentAuthorId
  const avatarSize = isReply ? "h-6 w-6" : "h-8 w-8"
  const isMine = Boolean(author) && author._id === myId
  const canDelete = isMine || isPostOwner

  const avatar = (
    <img 
      src={author?.displayPicture || defaultDp}
      alt={author ? `${author.username}'s profile picture` : "deleted user"}
      className={`${avatarSize} shrink-0 rounded-full object-cover`}
    />
  )

  return (
    <div className="flex gap-3">
      {profilePath ? <Link to={profilePath} onClick={onNavigate} replace>{avatar}</Link> : avatar}

      <div className="min-w-0 flex-1">
        <p className="text-sm">
          {author && (
            <Link 
              to={profilePath}
              onClick={onNavigate}
              replace
              className="mr-2 font-semibold text-text-primary hover:underline"
            >
              {author.username}
            </Link>
          )}
          <span className="text-xs text-text-secondary">
            {timeAgo(comment.createdAt)}{comment.isEdited && " · edited"}
          </span>
        </p>

        <p className={`mt-0.5 whitespace-pre-wrap break-words text-sm ${isDeleted ? "italic text-text-secondary" : "text-text-primary/90"}`}>
          {showMention && <span className="mr-1 text-accent">@{replyTo.username}</span>}
          {comment.message}
        </p>

        {!isDeleted && (
          <div className="mt-1 flex items-center gap-3">
            <button onClick={onReply} className={actionClass}>Reply</button>
            {isMine && <button onClick={onEdit} className={actionClass}>Edit</button>}
            {canDelete && <button onClick={onDelete} className={`${actionClass} hover:text-accent`}>Delete</button>}
          </div>
        )}
      </div>
        {!isDeleted && (
          <button
            onClick={onLike}
            aria-label={comment.isLiked ? "Unlike comment" : "Like comment"}
            aria-pressed={comment.isLiked}
            className={`flex shrink-0 cursor-pointer flex-col items-center gap-0.5 self-start pt-1 text-xs transition-colors ${comment.isLiked ? "text-accent" : "text-text-secondary hover:text-text-primary"}`}
          >
            <Heart size={14} strokeWidth={1.75} fill={comment.isLiked ? "currentColor" : "none"} />
            {comment.likesCount > 0 && <span className="tabular-nums">{comment.likesCount}</span>}
          </button>
        )}
    </div>
  )
}

export default CommentRow