import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import LoadingSpinner from "./LoadingSpinner";
import UserListItem from "./UserListItem";
import useUserSearch from "../hooks/useUserSearch";

const UserSearch = () => {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const { results, status, isLoading, hasQuery } = useUserSearch(query)

  useEffect(() => {
    if(!open) return
    const onPointerDown = (e) => {
      if(!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if(e.key === "Escape") setOpen(false)
    }

    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKey)
    
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const handleNavigate = () => {
    setOpen(false)
    setQuery("")
  }

  const showDropdown = open && hasQuery

  return (
    <div ref={wrapRef} className="relative w-full max-w-full">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
      <input
        value={query}
        onChange={e => { 
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search users"
        maxLength={30}
        className="w-full rounded-full border border-line bg-surface py-2 pl-9 pr-4 text-sm text-text-primary outline-none focus:border-accent"
      />

      {showDropdown && (
        <div className="absolute left-0 right-0 top-11 z-30 max-h-80 overflow-y-auto rounded-xl border border-line bg-bg py-1 shadow-lg">
          {isLoading ? (
            <div className="flex justify-center py-4 text-accent"><LoadingSpinner size="sm" /></div>
          ) : status === "failed" ? (
            <p className="px-3 py-4 text-center text-sm text-text-secondary">Search failed. Try again.</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-text-secondary">No users found.</p>
          ) : (
            results.map(user => (
              <UserListItem key={user._id} user={user} onNavigate={handleNavigate} />
            ))
          )}
        </div>
      )}
    </div>
  )
}


export default UserSearch