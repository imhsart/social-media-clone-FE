const renderCaption = (caption = "") => {
  return caption.split(/(#\w+)/g).map((part, i) => 
    i % 2 === 1
      ? <span key={i} className="text-accent">{part}</span>
      : part
  )
}

export default renderCaption