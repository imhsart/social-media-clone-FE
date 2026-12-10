import { useSelector, useDispatch } from "react-redux"
import { Pencil, Lock, Grid3X3 } from "lucide-react"
import axios from "axios"
import toast from "react-hot-toast"
import { updateDp, updateProfile } from "../redux/slices/UserSlice"
import defaultDp from "../assets/default_profile_picture.png"
import { useEffect, useState } from "react"
import EditProfile from "../components/EditProfile"
import ProfilePosts from "../components/ProfilePosts"
import { useParams } from "react-router-dom"
import LoadingSpinner from "../components/LoadingSpinner"
import { clearViewedProfile } from "../redux/slices/viewedProfileSlice"
import UserListModal from "../components/UserListModal"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const ProfilePage = () => {
  const { data: me } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [showEditModal, setShowEditModal] = useState(false)
  const [isImageUploading, setIsImageUploading] = useState(false)
  const [openList, setOpenList] = useState(null)
  const [imgPreview, setImgPreview] = useState(null)
  const { userId: paramId } = useParams()
  const isOwn = !paramId || paramId === me.userId
  const profileId = isOwn ? me.userId : paramId

  const [other, setOther] = useState({ data: null, status: "idle", error: null })
  const [isFollowPending, setIsFollowPending] = useState(false)

  useEffect(() => {
    if(isOwn) return
    const controller = new AbortController()

    async function loadProfile(){
      setOther({ data: null, status: "loading", error: null })
      try{
        const res = await axios.get(`${backendUrl}/auth/${paramId}`, {
          withCredentials: true,
          signal: controller.signal
        })
        setOther({ data: res.data.data, status: "succeeded", error: null})
      }
      catch(error){
        if(axios.isCancel(error)) return
        setOther({ data: null, status: "failed", error: error?.response?.data?.message || "Failed to load profile." })
      }
    }
    loadProfile()
    
    return () => controller.abort()
  }, [isOwn, paramId])  

  const userData = isOwn ? me : other.data

  if(!isOwn && (other.status !== "succeeded" || other.data?._id !== paramId)){
    return (
      <div className="flex min-h-screen items-center justify-center text-text-secondary">
        {other.status === "failed" ? <p className="text-sm">{other.error}</p> : <LoadingSpinner size="lg" className="text-accent" />}
      </div>
    )
  }
  const canViewLists = isOwn || userData.isProfilePublic || userData.isFollowedByMe
  const fullName = [userData.firstName, userData.lastName].filter(Boolean).join(" ")

  const stats = [
    { label: "Posts", value: userData.postCount },
    { label: "Followers", value: userData.followersCount, list: "followers" },
    { label: "Following", value: userData.followingCount, list: "following" },
  ]

  function formatJoinDate(dateString){
    if(!dateString) return "recently"
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    })
  }

  async function handleFollowToggle() {
    if(isFollowPending) return
    setIsFollowPending(true)
    const wasFollowing = other.data.isFollowedByMe
    try{
      const response = wasFollowing 
        ? await axios.delete(`${backendUrl}/auth/${paramId}/unfollow`, { withCredentials: true })
        : await axios.post(`${backendUrl}/auth/${paramId}/follow`, {}, {withCredentials: true})
      
      toast.success(response.data.message)
      const delta = wasFollowing ? -1 : 1
      dispatch(clearViewedProfile())
      dispatch(updateProfile({ followingCount: me.followingCount + delta }))
      setOther(o => ({
        ...o,
        data: { ...o.data, isFollowedByMe: !wasFollowing, followersCount: o.data.followersCount + delta}
      }))
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Couldn't update follow status.")
    }
    finally{
      setIsFollowPending(false)
    }
  }

  async function handleImageUpdate(e){
    const file = e.target.files[0]
    if(!file){
      toast.error("No file was selected.")
      return
    }
    if(!file.type.startsWith("image/")){
      toast.error("File must be an image")
      return
    }
    const maxSize = 3 * 1024 * 1024
    if(file.size > maxSize){
      toast.error("File size must be 3MB or less.")
      return
    }
    if(imgPreview){
      URL.revokeObjectURL(imgPreview)
    }
    const previewUrl = URL.createObjectURL(file)
    setImgPreview(previewUrl)
    const imageData = new FormData()
    imageData.append("file", file)
    e.target.value=""
    setIsImageUploading(true)
    try{
      const response = await axios.patch(`${backendUrl}/profile/edit/profile-picture`, imageData, {withCredentials: true})
      if(response.data.success){
        toast.success(response.data.message)
        dispatch(updateDp(response.data.data))
        URL.revokeObjectURL(previewUrl)
        setImgPreview(null)
      }
    }
    catch(error){
      console.log(error)
      URL.revokeObjectURL(previewUrl)
      setImgPreview(null)
      toast.error(error?.response?.data?.message || "Failed to update the profile picture. Please try again.")
    }
    finally{
      setIsImageUploading(false)
    }
  }


  return (
    <div className="mx-auto max-w-3xl min-h-screen">
      {/* Banner */}
      <div className="relative h-28 md:h-40 rounded-b-2xl bg-gradient-to-br from-accent-soft via-surface to-bg overflow-hidden">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,var(--color-accent),transparent_60%)]" />
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_80%_80%,var(--color-accent-soft),transparent_50%)]" />
      </div>

      <div className="px-4 md:px-8 -mt-12 md:-mt-14 flex items-end justify-between">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-accent/40 blur-md" />
          <img
            src={imgPreview || userData?.displayPicture || defaultDp}
            alt="profile-picture"
            className="relative h-24 w-24 md:h-32 md:w-32 object-cover rounded-full ring-4 ring-bg shrink-0"
          />
          {isOwn && (
            <label
              htmlFor="update-image"
              aria-disabled={isImageUploading}
              className={`absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-cream cursor-pointer transition-colors ring-2 ring-bg ${
                isImageUploading ? "opacity-50 cursor-not-allowed pointer-events-none" : "cursor-pointer hover:bg-accent-soft"
              }`}
            >
              <Pencil size={14} strokeWidth={2} />
              <input 
                type="file"
                id="update-image"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpdate}
                disabled={isImageUploading}
                />
            </label>
          )}
        </div>
        {isOwn ? (
          <button
            onClick={() => setShowEditModal(true)}
            className="mt-4 md:mt-0 mb-1 md:mb-4 rounded-full border border-accent px-5 py-2 text-sm font-medium text-accent hover:bg-accent-soft cursor-pointer hover:text-cream transition-colors"
          >
            Edit profile
          </button>
        ) : (
          <button
            onClick={handleFollowToggle}
            disabled={isFollowPending}
            className={`mt-4 md:mt-0 mb-1 md:mb-4 rounded-full px-5 py-2 text-sm font-medium cursor-pointer transition-colors disabled:opacity-60 ${userData.isFollowedByMe ? "border border-accent text-accent hover:bg-accent-soft hover:text-cream" : "bg-accent text-cream hover:bg-accent-soft"}`}
          >
            {userData.isFollowedByMe ? "Following" : "Follow"}
          </button>
        )}
        
      </div>

      <div className="px-4 md:px-8 mt-3">
        <h1 className="text-lg md:text-xl font-semibold text-text-primary">
          {fullName || userData.username}
        </h1>
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            @{userData?.username || "username"}
          </p>
          {!userData?.isProfilePublic && (
            <span className="flex items-center gap-1 text-[11px] text-text-secondary border border-line rounded-full px-2 py-0.5">
              <Lock size={10} />
              Private
            </span>
          )}
        </div>
        <p className="text-xs text-cream mt-1">
          Joined {formatJoinDate(userData?.createdAt)}
        </p>
      </div>

      {/* Stat bubbles */}
      <div className="px-4 md:px-8 mt-5 flex gap-3 md:gap-4">
        {stats.map(({ label, value, list }) => {
          const content = (
            <>
              <span className="text-xl md:text-2xl font-semibold text-accent">{value}</span>
              <span className="text-xs md:text-sm text-text-secondary">{label}</span>
            </>
          )
          const bubbleClass = "flex-1 md:flex-none md:min-w-32 rounded-2xl bg-surface border border-line px-4 py-3 md:py-4 flex flex-col items-center gap-1 hover:border-accent-soft hover:-translate-y-0.5 transition-all"

          return list && canViewLists ? (
            <button key={label} onClick={() => setOpenList(list)} className={`${bubbleClass} cursor-pointer`}>
              {content}
            </button>
          ) : (
            <div key={label} className={bubbleClass}>{content}</div>
          )
        })}
      </div>

      {/* Bio */}
      <div className="px-4 md:px-8 mt-6">
        <div className="rounded-2xl bg-surface border border-line px-4 py-4 md:px-6 md:py-5">
          <h2 className="text-xs uppercase tracking-wide text-text-secondary mb-1.5">
            Bio
          </h2>
          <p className="text-sm md:text-base text-text-primary/90">
            {userData?.bio || (isOwn ? "Add a short bio to tell people about yourself." : "")}
          </p>
        </div>
      </div>

      {/* Posts */}
      <div className="mt-8 border-t border-line px-4 md:px-8">
        <div className="flex -mb-px">
          <div className="relative flex items-center gap-2 py-3 text-sm font-medium text-accent">
            <Grid3X3 size={16} />
            Posts
            <span className="absolute left-0 -bottom-px h-[2px] w-full bg-accent rounded-full" />
          </div>
        </div>
        <div className="py-6">
          <ProfilePosts key={`${profileId}-${userData.isFollowedByMe}`} userId={profileId} />
        </div>
      </div>
      {showEditModal && (
        <EditProfile
          userData={userData}
          onClose={() => setShowEditModal(false)}
          isOpen={showEditModal}
        />
      )}
      {openList && (
        <UserListModal
          title={openList === "followers" ? "Followers" : "Following"}
          url={`${backendUrl}/post/${profileId}/${openList}`}
          emptyText={openList === "followers" ? "No followers yet." : "Not following anyone yet."}
          onClose={() => setOpenList(null)}
        />
      )}
    </div>
  )
}

export default ProfilePage