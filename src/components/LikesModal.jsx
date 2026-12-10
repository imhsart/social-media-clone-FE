import UserListModal from "./UserListModal"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const LikesModal = ({ postId, onClose }) => (
  <UserListModal 
    title="Liked by"
    url={`${backendUrl}/post/liked-user/${postId}`}
    emptyText="No likes yet."
    onClose={onClose}
  />
)

export default LikesModal