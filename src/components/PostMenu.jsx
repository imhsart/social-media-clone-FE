import { useEffect, useState, useRef } from "react"
import { useDispatch, useSelector } from "react-redux"
import axios from "axios"
import toast from "react-hot-toast"
import { updateProfile } from "../redux/slices/UserSlice"
import { postUpdated, postDeleted } from "../redux/slices/PostsSlice"
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import LoadingSpinner from "./LoadingSpinner"
import { createPortal } from "react-dom"
const backendUrl = import.meta.env.VITE_BACKEND_URL

const CAPTION_LIMIT = 250

//rendering in a portal so the card's overflow style can't clip it
const Modal = ({ title, onClose, locked, children }) => {

  useEffect(() => {
    const onKey = (e) => {
      if(e.key === "Escape" && !locked) onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose, locked])

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-bg/80 px-4 backdrop-blur-sm"
      onMouseDown={() => !locked && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 font-mono text-text-primary"
      >
        {children}
      </div>
    </div>,
    document.body
  )
}

const EditPostModal = ({ post, onClose }) => {
  const dispatch = useDispatch()
  const [caption, setCaption] = useState(post.caption || "")
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave(){
    const trimmed = caption.trim()

    if(trimmed === (post.caption || "")){
      onClose()
      return
    }

    //mentions updation logic to implement

    if(!post.media?.url && !trimmed){
      toast.error("A post without media needs a caption.")
      return
    }
    setIsSaving(true)
    try{
      const response = await axios.patch(`${backendUrl}/post/edit/${post._id}`, 
        {caption: trimmed}, 
        {withCredentials: true}
      )
      if(response.data.success){
        dispatch(postUpdated(response.data.data))
        toast.success(response.data.message)
        onClose()
      }
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Failed to edit the post. Please try again.")
    }
    finally{
      setIsSaving(false)
    }
  }

  return (
    <Modal title="Edit post" onClose={onClose} locked={isSaving}>
      <h2 className="text-base font-semibold">Edit caption</h2>
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={CAPTION_LIMIT}
        rows={5}
        autoFocus
        disabled={isSaving}
        className="mt-3 w-full resize-none rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-accent disabled:opacity-60"
      />
        <p className="mt-1 text-right text-xs text-text-secondary">
          {caption.length}/{CAPTION_LIMIT}
        </p>
        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="cursor-pointer rounded-full border border-line px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-accent-soft disabled:opacity-60"
          >
            {isSaving && <LoadingSpinner size="sm" />}
            Save changes
          </button>
        </div>
    </Modal>
  )
}


const DeletePostModal = ({ post, onClose }) => {
  const dispatch = useDispatch()
  const postCount = useSelector(state => state.user.data?.postCount)
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete(){
    setIsDeleting(true)
    try{
      const response = await axios.delete(`${backendUrl}/post/delete/${post._id}`, {withCredentials: true})
      if(response.data.success){
        dispatch(postDeleted(post._id))
        if(typeof postCount === "number"){
          dispatch(updateProfile({ postCount: Math.max(postCount - 1, 0) }))
        }
        toast.success(response.data.message)
      }
    }
    catch(error){
      toast.error(error?.response?.data?.message || "Failed to delete the post. Please try again.")
      setIsDeleting(false)
    }
  }

  return (
    <Modal title="Delete post" onClose={onClose} locked={isDeleting}>
      <h2 className="text-base font-semibold">Delete this post?</h2>
      <p className="mt-2 text-sm text-text-secondary">
        The post, its comments and its media will be permanently removed. This can't be undone.
      </p>
      <div className="mt-5 flex justify-end gap-3">
        <button
          onClick={onClose}
          disabled={isDeleting}
          className="cursor-pointer rounded-full border border-line px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-accent-soft disabled:opacity-60"
        >
          {isDeleting && <LoadingSpinner size="sm" />}
          Delete post
        </button>
      </div>
    </Modal>
  )
}


const PostMenu = ({ post, isOpen, onOpenChange }) => {
  const [modal, setModal] = useState(null)
  const wrapRef = useRef(null)

  useEffect(() => {
    if(!isOpen) return
    const onPointerDown = (e) => {
      if(!wrapRef.current?.contains(e.target)) onOpenChange(false)
    }
    const onKey = (e) => {
      if(e.key === "Escape") onOpenChange(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKey)

    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [isOpen, onOpenChange])

  const openModal = (name) => {
    onOpenChange(false)
    setModal(name)
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => onOpenChange(!isOpen)}
        aria-label="Post options"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-line hover:text-text-primary"
      >
        <MoreHorizontal size={20} />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-lg"
        >
          <button
            role="menuitem"
            onClick={() => openModal("edit")}
            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm text-text-primary transition-colors hover:bg-surface"
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            role="menuitem"
            onClick={() => openModal("delete")}
            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm text-accent transition-colors hover:bg-surface"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      )}

      {modal === "edit" && <EditPostModal post={post} onClose={() => setModal(null)} />}
      {modal === "delete" && <DeletePostModal post={post} onClose={() => setModal(null)} />}
    </div>
  )
}

export default PostMenu