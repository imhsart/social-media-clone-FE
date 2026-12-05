import { Link } from "react-router-dom";
import { Play, AlignLeft } from "lucide-react";
import renderCaption from "../utils/renderCaption";

const getPoster = (url) => url?.replace(/\.[^./]+$/, ".jpg")

const PostTile = ({ post, to }) => {
  const { media, caption } = post
  const hasMedia = Boolean(media?.url)
  const isVideo = media?.resourceType === "video"

  return (
    <Link
      to={to}
      className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border border-line bg-surface"
    >
      {hasMedia ? (
        <>
          <img
            src={isVideo ? getPoster(media.url) : media.url}
            alt="post"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {isVideo && <Play size={14} className="absolute right-2 top-2 text-cream" />}
        </>
      ) : (
        <>
          <p className="line-clamp-5 break-words py-2.5 px-3 text-[11px] leading-snug text-text-primary/90 sm:line-clamp-8 sm:p-3 sm:text-xs">
            {renderCaption(caption)}
          </p>
          <AlignLeft size={14} className="absolute bottom-2 right-2 text-text-secondary" />
        </>
      )}
      <div className="absolute inset-0 bg-bg/0 transition-colors group-hover:bg-bg/30" />
    </Link>
  )
}

export default PostTile