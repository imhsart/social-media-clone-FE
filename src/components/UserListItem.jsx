import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import defaultDp from "../assets/default_profile_picture.png"

const UserListItem = ({ user, onNavigate }) => {
  const myId = useSelector(state => state.user.data?.userId)
  const to = user._id === myId ? "/profile" : `/user/${user._id}`
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ")

  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-surface"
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
  )
}

export default UserListItem