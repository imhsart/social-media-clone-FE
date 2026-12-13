import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import defaultDp from "../assets/default_profile_picture.png"
import FollowButton from "./FollowButton";


const UserListItem = ({ user, onNavigate, showFollow = false, replace = false }) => {
  const myId = useSelector(state => state.user.data?.userId)
  const isSelf = user._id === myId
  const to = isSelf ? "/profile" : `/user/${user._id}`
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ")

  return (
    <div className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-surface">
      <Link
        to={to}
        replace={replace}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <img 
          src={user.displayPicture || defaultDp}
          alt={`${user.username}'s profile picture`}
          className="h-10 w-10 shrink-0 rounded-full object-cover"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-text-primary">{user.username}</p>
          {fullName && <p className="truncate text-xs text-text-secondary">{fullName}</p>}
        </div>
      </Link>
      {showFollow && !isSelf && (
        <FollowButton userId={user._id} initialFollowing={user.isFollowedByMe === true} />
      )}
    </div>
  )
}

export default UserListItem