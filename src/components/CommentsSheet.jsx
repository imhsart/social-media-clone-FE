import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { X } from "lucide-react";
import LoadingSpinner from "./LoadingSpinner";
import CommentRow from "./CommentRow";
import Modal from "./Modal";
import useComments from "../hooks/useComments";
import defaultDp from "../assets/default_profile_picture.png"

const COMMENT_LIMIT = 200

const DeleteCommentModal = ({ onConfirm, onClose }) => {
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleConfirm(){
    setIsDeleting(true)
    const ok = await onConfirm()
    if(!ok) setIsDeleting(false)
  }

  return (
    <Modal title="Delete comment" onClose={onClose} locked={isDeleting}>
      <h2 className="text-base font-semibold">Delete this comment?</h2>
      <p className="mt-2 text-sm text-text-secondary">This can't be undone.</p>
      <div className="mt-5 flex justify-end gap-3">
        <button
          onClick={onClose}
          disabled={isDeleting}
          className="cursor-pointer rounded-full border border-line px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={isDeleting}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-accent-soft disabled:opacity-60"
        >
          {isDeleting && <LoadingSpinner size="sm" />}
          Delete
        </button>
      </div>
    </Modal>
  )
}

const CommentsSheet = ({ postId, isPostOwner = false, onClose, onCountChange }) => {
  const me = useSelector(state => state.user.data)
  const { comments, page, hasMore, status, threads, isPosting, loadComments, loadReplies, toggleReplies, addComment, toggleLike, editComment, deleteComment } = useComments(postId)
  const [text, setText] = useState("")
  const [replyTarget, setReplyTarget] = useState(null)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const listRef = useRef(null)
  const sentinelRef = useRef(null)
  const inputRef = useRef(null)

  const canLoadMore = hasMore && status === "succeeded"
  const canPost = text.trim().length > 0 && !isPosting

  const visibleComments = comments.filter(c => !(c.isDeleted && c.replyCount === 0))

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prevOverflow }
  }, [])


  useEffect(() => {
    const onKey = (e) => { if(e.key === "Escape" && !deleteTarget) onClose() }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
    }
  }, [onClose, deleteTarget])

  useEffect(() => {
    const node = sentinelRef.current
    if(!node || !canLoadMore) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if(entry.isIntersecting){
          loadComments(page + 1)
        }
      }, { rootMargin: "100px" }
    )
    observer.observe(node)

    return () => observer.disconnect()
  }, [canLoadMore, page, loadComments])

  const cancelComposer = () => {
    setText("")
    setReplyTarget(null)
    setEditTarget(null)
  }

  const startReply = (comment, parentId) => {
    if(!comment.author) return
    if(editTarget){
      setEditTarget(null)
      setText("")
    }
    setReplyTarget({ commentId: comment._id, parentId, username: comment.author.username })
    inputRef.current?.focus()
  }

  const startEdit = (comment, parentId) => {
    setReplyTarget(null)
    setEditTarget({ commentId: comment._id, parentId, original: comment.message })
    setText(comment.message)
    inputRef.current?.focus()
  }

  async function handleSubmit(){
    const message = text.trim()
    if(!message || isPosting) return
    if(editTarget){
      if(message === editTarget.original){
        cancelComposer()
        return
      }
      const ok = await editComment(editTarget.commentId, editTarget.parentId, message)
      if(ok) cancelComposer()
      return
    }

    const wasReply = Boolean(replyTarget)
    const ok = await addComment(message, replyTarget)
    if(ok){
      cancelComposer()
      onCountChange(1)
      if(!wasReply) listRef.current?.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  async function confirmDelete(){
    const { commentId, parentId } = deleteTarget
    const ok = await deleteComment(commentId, parentId)
    if(ok){
      onCountChange(-1)
      if(replyTarget?.commentId === commentId || editTarget?.commentId === commentId){
        cancelComposer()
      }
      setDeleteTarget(null)
    }
    return ok
  }

  const handleKeyDown = (e) => {
    if(e.key === "Enter" && !e.shiftKey){
      e.preventDefault()
      handleSubmit()
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-bg/80 backdrop-blur-sm md:items-center md:px-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Comments"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-[75dvh] w-full max-w-lg animate-sheet-up flex-col overflow-hidden rounded-t-2xl border border-line bg-surface font-mono text-text-primary md:h-[70dvh] md:rounded-2xl"
      >
        <header className="relative flex items-center justify-center border-b border-line px-4 py-3">
          <span className="absolute top-1.5 h-1 w-10 rounded-full bg-line md:hidden" />
          <h2 className="text-sm font-semibold">Comments</h2>
          <button
            onClick={onClose}
            aria-label="Close comments"
            className="absolute right-2 cursor-pointer text-text-secondary transition-colors hover:text-text-primary"
          >
            <X size={18} />
          </button>
        </header>

        <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4">
          {status === "loading" && comments.length === 0 && (
            <div className="flex justify-center py-10 text-accent"><LoadingSpinner size="md" /></div>
          )}

          {status === "failed" && comments.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-10 text-text-secondary">
              <p className="text-sm">Couldn't load comments.</p>
              <button onClick={() => loadComments(1)} className="cursor-pointer text-sm text-accent hover:underline">
                Try again
              </button>
            </div>
          )}

          {status === "succeeded" && visibleComments.length === 0 && (
            <p className="py-10 text-center text-sm text-text-secondary">No comments yet. Start the conversation.</p>
          )}

          {visibleComments.length > 0 && (
            <div className="flex flex-col gap-5">
              {visibleComments.map(comment => {
                const thread = threads[comment._id]
                return (
                  <div key={comment._id}>
                    <CommentRow
                      comment={comment}
                      isPostOwner={isPostOwner}
                      onReply={() => startReply(comment, comment._id)}
                      onLike={() => toggleLike(comment._id, null)}
                      onEdit={() => startEdit(comment, null)}
                      onDelete={() => setDeleteTarget({ commentId: comment._id, parentId: null})}
                      onNavigate={onClose}
                    />

                    {comment.replyCount > 0 && (
                      <div className="ml-11 mt-2">
                        <button
                          onClick={() => toggleReplies(comment._id)}
                          className="cursor-pointer text-xs text-text-secondary transition-colors hover:text-text-primary"
                        >
                          {thread?.open
                            ? "Hide replies"
                            : `View ${comment.replyCount} ${comment.replyCount === 1 ? "reply" : "replies"}`
                          }
                        </button>

                        {thread?.open && (
                          <div className="mt-3 flex flex-col gap-3">
                            {thread.items.filter(r => !r.isDeleted).map(reply => (
                              <CommentRow
                                key={reply._id}
                                comment={reply}
                                isReply
                                isPostOwner={isPostOwner}
                                parentAuthorId={comment.author?._id}
                                onReply={() => startReply(reply, comment._id)}
                                onLike={() => toggleLike(reply._id, comment._id)}
                                onEdit={() => startEdit(reply, comment._id)}
                                onDelete={() => setDeleteTarget({ commentId: reply._id, parentId: comment._id})}
                                onNavigate={onClose}
                              />
                            ))}
                            {thread.status === "loading" && <LoadingSpinner size="sm" className="text-accent" />}
                            {thread.status === "failed" && (
                              <button
                                onClick={() => loadReplies(comment._id, thread.page + 1)}
                                className="cursor-pointer text-left text-xs text-accent hover:underline"
                              >
                                Couldn't load replies. Tap to retry.
                              </button>
                            )}
                            {thread.status === "succeeded" && thread.hasMore && (
                              <button
                                onClick={() => loadReplies(comment._id, thread.page + 1)}
                                className="cursor-pointer text-left text-xs text-text-secondary hover:text-text-primary"
                              >
                                View more replies
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <div ref={sentinelRef} className="flex justify-center py-3">
            {status === "loading" && comments.length > 0 && <LoadingSpinner size="sm" className="text-accent" />}
            {status === "failed" && comments.length > 0 && (
              <button onClick={() => loadComments(page + 1)} className="cursor-pointer text-sm text-accent hover:underline">
                Couldn't load more. Tap to retry.
              </button>
            )}
          </div>
        </div>

        <footer className="border-t border-line px-4 py-3">
          {replyTarget && (
            <div className="mb-2 flex items-center justify-between text-xs text-text-secondary">
              <span>Replying to <span className="text-accent">@{replyTarget.username}</span></span>
              <button 
                onClick={() => setReplyTarget(null)}
                aria-label="Cancel reply"
                className="cursor-pointer hover:text-text-primary"
              >
                <X size={14} />
              </button>
            </div>
          )}
          {editTarget && (
            <div className="mb-2 flex items-center justify-between text-xs text-text-secondary">
              <span>Editing comment</span>
              <button
                onClick={cancelComposer}
                aria-label="Cancel edit"
                className="cursor-pointer hover:text-text-primary"
              >
                <X size={14} />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <img
              src={me?.displayPicture || defaultDp}
              alt="Your profile picture"
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={COMMENT_LIMIT}
              rows={1}
              placeholder={editTarget ? "Edit your comment..." : replyTarget ? "Write a reply..." : "Add a comment..."}
              className="max-h-24 min-h-9 flex-1 resize-none rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text-primary outline-none [field-sizing:content] focus:border-accent"
            />
            <button
              onClick={handleSubmit}
              disabled={!canPost}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-cream transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPosting && <LoadingSpinner size="sm" />}
              {editTarget ? "Save" : "Post"} 
            </button>
          </div>
        </footer>

        {deleteTarget && (
          <DeleteCommentModal
            onConfirm={confirmDelete}
            onClose={() => setDeleteTarget(null)}
          />
        )}
      </div>
    </div>,
    document.body
  )
}

export default CommentsSheet