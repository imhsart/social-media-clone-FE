import { createPortal } from "react-dom"
import useBodyScrollLock from "../hooks/useBodyScrollLock"
import { useEffect } from "react"

//rendering in a portal so the card's overflow style can't clip it
const Modal = ({ title, onClose, locked, children }) => {
  useBodyScrollLock()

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

export default Modal