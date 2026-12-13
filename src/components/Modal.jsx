import { createPortal } from "react-dom"
import useBodyScrollLock from "../hooks/useBodyScrollLock"
import useBackToClose from "../hooks/useBackToClose"
import { useEffect } from "react"

//rendering in a portal so the card's overflow style can't clip it
//sheet: bottom sheet on mobile (slide - up), centered card from md up
const Modal = ({ title, onClose, locked, sheet = false, children }) => {
  useBodyScrollLock()
  useBackToClose(() => {
    if(!locked) onClose()
  })

  useEffect(() => {
    const onKey = (e) => {
      if(e.key === "Escape" && !locked) onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose, locked])

  const overlayClass = sheet 
    ? "items-end md:items-center md:px-4" 
    : "items-center px-4"

  const dialogClass = sheet 
    ? "animate-sheet-up rounded-t-2xl pb-[calc(1.25rem + env(safe-area-inset-bottom))] md:animate-none md:rounded-2xl md:pb-5"
    : "rounded-2xl"

  return createPortal(
    <div
      className={`fixed inset-0 z-[60] flex justify-center bg-bg/80 backdrop-blur-sm ${overlayClass}`}
      onMouseDown={() => !locked && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full max-w-md border border-line bg-surface p-5 font-mono text-text-primary ${dialogClass}`}
      >
        {children}
      </div>
    </div>,
    document.body
  )
}

export default Modal