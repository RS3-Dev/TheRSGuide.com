import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const subscribeToMotion = (callback: () => void) => {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}
const prefersReducedMotion = () => window.matchMedia(reducedMotionQuery).matches

type GuideAnimationProps = {
  src: string
  poster: string
  label: string
  width: number
  height: number
}

/** Load the clip near the viewport; keep manual playback available for all users. */
export function GuideAnimation({ src, poster, label, width, height }: GuideAnimationProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [nearViewport, setNearViewport] = useState(false)
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => true)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!('IntersectionObserver' in window)) {
      // Native controls can still load the clip when autoplay is unavailable.
      video.src = src
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearViewport(true)
        if (!prefersReducedMotion()) void video.play().catch(() => { /* Manual controls remain available. */ })
      }
      else video.pause()
    }, { rootMargin: '200px' })
    observer.observe(video)
    return () => observer.disconnect()
  }, [src])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (reducedMotion) video.pause()
    else if (nearViewport) void video.play().catch(() => { /* Manual controls remain available. */ })
  }, [nearViewport, reducedMotion])

  return (
    <video
      ref={videoRef}
      src={nearViewport ? src : undefined}
      poster={poster}
      aria-label={label}
      width={width}
      height={height}
      autoPlay={nearViewport && !reducedMotion}
      muted
      loop
      playsInline
      controls
      preload="none"
      className="h-auto max-w-full rounded-lg border"
    >
      <a href={src}>Watch {label}</a>
    </video>
  )
}
