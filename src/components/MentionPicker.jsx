import { useState } from "react";
import { Search, X, Check } from "lucide-react";
import Modal from "./Modal"
import LoadingSpinner from "./LoadingSpinner"
import useUserSearch from "../hooks/useUserSearch"
import defaultDp from "../assets/default_profile_picture.png"

const MAX_MENTIONS = 10

const MentionPicker = ({ initial = [], onDone, onClose }) => {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState(initial)
  const { results, status, isLoading, hasQuery } = useUserSearch(query)

  const selectedIds = new Set(selected.map(u => u._id))
  const atLimit = selected.length >= MAX_MENTIONS

  const toggle = (user) => {
    setSelected(prev => {
      if(prev.some(u => u._id === user._id)) return prev.filter(u => u._id !== user._id)
      return prev.length >= MAX_MENTIONS ? prev : [...prev, user]
    })
  }

  const handleDone = () => {
    onDone(selected)
    onClose()
  }

  return (
    <Modal title="Tag people" onClose={onClose}>
      <h2 className="text-base font-semibold">Tag people</h2>

      <div className="relative mt-3">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search users"
          maxLength={30}
          autoFocus
          className="w-full rounded-full border border-line bg-bg py-2 pl-9 pr-4 text-sm text-text-primary outline-none focus:border-accent"
        />
      </div>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {selected.map(user => (
            <span
              key={user._id}
              className="flex items-center gap-1 rounded-full border border-accent-soft bg-bg py-1 pl-3 pr-1.5 text-xs text-text-primary"
            >
              @{user.username}
              <button
                onClick={() => toggle(user)}
                aria-label={`Remove ${user.username}`}
                className="cursor-pointer rounded-full p-0.5 text-text-secondary transition-colors hover:text-accent"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="-mx-2 mt-3 h-64 overflow-y-auto">
        {!hasQuery ? (
          <p className="py-10 text-center text-sm text-text-secondary">Search for people to tag.</p>  
        ) : isLoading ? (
          <div className="flex justify-center py-10 text-accent"><LoadingSpinner size="md" /></div>
        ) : status === "failed" ? (
          <p className="py-10 text-center text-sm text-text-secondary">Search failed. Try again</p>
        ) : results.length === 0 ? (
          <p className="py-10 text-center text-sm text-text-secondary">No users found.</p>
        ) : (
          results.map(user => {
            const isSelected = selectedIds.has(user._id)
            const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ")
            return (
              <button
                key={user._id}
                onClick={() => toggle(user)}
                disabled={atLimit && !isSelected}
                aria-pressed={isSelected}
                className="flex w-full cursor-pointer items-center gap-3 px-2 py-2 text-left transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40"
              >
                <img
                  src={user.displayPicture || defaultDp}
                  alt={`${user.username}'s profile picture`}
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text-primary">{user.username}</p>
                  {fullName && <p className="truncate text-xs text-text-secondary">{fullName}</p>}
                </div>
                {isSelected && <Check size={16} className="shrink-0 text-accent" />}
              </button>
            )
          })
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-text-secondary">{selected.length}/{MAX_MENTIONS}</span>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="cursor-pointer rounded-full border border-line px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary"
          >
            Cancel
          </button>
          <button
            onClick={handleDone}
            className="cursor-pointer rounded-full bg-accent px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-accent-soft"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default MentionPicker