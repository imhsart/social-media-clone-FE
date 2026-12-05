import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

const COLLAPSED_COUNT = 3

const PostMentions = ({ mentions = [] }) => {
  const myId = useSelector(state => state.user.data?.userId)
  const [expanded, setExpanded] = useState(false)

  const users = mentions.filter(m => m && typeof m === "object" && m.username)
  if(users.length === 0) return null

  const visible = expanded ? users : users.slice(0, COLLAPSED_COUNT)
  const hiddenCount = users.length - visible.length

  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-text-secondary">
      <span>with</span>
      {visible.map((user, i) => (
        <span key={user._id}>
          <Link
            to={user._id === myId ? "/profile" : `/user/${user._id}`}
            className="text-accent hover:underline"
          >
            @{user.username}
          </Link>
          {(i < visible.length - 1 || hiddenCount > 0) && ","}
        </span>
      ))}
      {hiddenCount > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="cursor-pointer transition-colors hover:text-text-primary"
        >
          +{hiddenCount} more
        </button>
      )}
    </p>
  )
}

export default PostMentions