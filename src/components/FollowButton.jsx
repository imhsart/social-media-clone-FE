import useFollow from "../hooks/useFollow";

const FollowButton = ({ userId, initialFollowing = false }) => {
  const { isFollowing, toggle } = useFollow(userId, initialFollowing)

  return (
    <button
      onClick={toggle}
      aria-pressed={isFollowing}
      className={`w-24 shrink-0 cursor-pointer rounded-full py-1 text-center text-xs font-medium transition-colors ${isFollowing 
        ? "border border-accent text-accent hover:bg-accent-soft hover:text-cream" 
        : "border border-accent bg-accent text-cream hover:bg-accent-soft"
      }`}
    >
      {isFollowing ? "Following" : "Follow"}
    </button>
  )
}

export default FollowButton