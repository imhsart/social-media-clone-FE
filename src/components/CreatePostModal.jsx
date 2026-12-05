import { useState } from "react";
import { ImagePlus, X, AtSign } from "lucide-react";
import Modal from "./Modal";
import MentionPicker from "./MentionPicker";
import LoadingSpinner from "./LoadingSpinner";
import useCreatePost, { CAPTION_LIMIT } from "../hooks/useCreatePost";

const CreatePostModal = ({ onClose }) => {
  const [showPicker, setShowPicker] = useState(false)
  const {
    caption, setCaption,
    preview, selectFile, removeFile,
    mentions, setMentions, removeMention, 
    isPosting, canPost, submit
  } = useCreatePost({ onSuccess: onClose })

  return (
    <Modal title="Create Post" onClose={onClose} locked={isPosting || showPicker}>
      <h2 className="text-base font-semibold">Create Post</h2>

      <textarea
        value={caption}
        onChange={e => setCaption(e.target.value)}
        maxLength={CAPTION_LIMIT}
        rows={4}
        autoFocus
        disabled={isPosting}
        placeholder="What's on your mind? Use #hashtags to be found."
        className="mt-3 w-full resize-none rounded-xl border border-line bg-bg px-3 py-2 text-sm text-text-primary outline-none focus:border-accent disabled:opacity-60"
      />
      <p className="mt-1 text-right text-xs text-text-secondary">
        {caption.length}/{CAPTION_LIMIT}
      </p>

      {preview ? (
        <div className="relative mt-2 h-56 overflow-hidden rounded-xl border border-line bg-bg">
          {preview.isVideo ? (
            <video src={preview.url} controls playsInline className="h-full w-full bg-black object-contain" />
          ) : (
            <img src={preview.url} alt="Selected media preview" className="h-full w-full object-contain" />
          )}
          <button 
            onClick={removeFile}
            disabled={isPosting}
            aria-label="Remove media"
            className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-bg/80 text-text-primary transition-colors hover:text-accent disabled:opacity-50"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <label 
          htmlFor="create-post-media"
          className={`mt-2 flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line text-text-secondary transition-colors hover:border-accent hover:text-text-primary ${isPosting ? "pointer-events-none opacity-50" : ""} `}
        >
          <ImagePlus size={22} strokeWidth={1.5} />
          <span className="text-xs">Add a photo or video</span>
          <input 
            id="create-post-media"
            type="file"
            accept="image/*,video/*"
            className="hidden"
            disabled={isPosting}
            onChange={e => {
              selectFile(e.target.files?.[0])
              e.target.value = ""
            }}
          />
        </label>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setShowPicker(true)}
          disabled={isPosting}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
        >
          <AtSign size={14} />
          {mentions.length > 0 ? `Tagged ${mentions.length}` : "Tag people"}
        </button>
        {mentions.map(user => (
          <span
            key={user._id}
            className="flex items-center gap-1 rounded-full border border-accent-soft bg-bg py-1 pl-3 pr-1.5 text-xs text-text-primary"
          >
            @{user.username}
            <button
              onClick={() => removeMention(user._id)}
              disabled={isPosting}
              aria-label={`Remove $${user.username}`}
              className="cursor-pointer rounded-full p-0.5 text-text-secondary transition-colors hover:text-accent"
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-3">
        <button
          onClick={onClose}
          disabled={isPosting}
          className="cursor-pointer rounded-full border border-line px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={submit}
          disabled={!canPost}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPosting && <LoadingSpinner size="sm" />}
          Post
        </button>
      </div>

      {showPicker && (
        <MentionPicker
          initial={mentions}
          onDone={setMentions}
          onClose={() => setShowPicker(false)}
        />
      )}
    </Modal>
  )
}


export default CreatePostModal