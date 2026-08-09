import React, { useEffect, useState } from 'react'
import { User } from 'lucide-react'

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg=='

export function ImageWithFallback(props) {
  const [didError, setDidError] = useState(false)

  useEffect(() => {
    setDidError(false)
  }, [props.src])

  const handleError = () => {
    setDidError(true)
  }

  const {
    src,
    alt,
    style,
    className,
    onContextMenu,
    onDragStart,
    ...rest
  } = props
  const protectedStyle = {
    ...style,
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
  }
  const handleContextMenu = (event) => {
    event.preventDefault()
    onContextMenu?.(event)
  }
  const handleDragStart = (event) => {
    event.preventDefault()
    onDragStart?.(event)
  }

  if (!src) {
    return (
      <div
        className={`inline-flex items-center justify-center bg-[#F3F4F6] text-[#9CA3AF] ${className ?? ''}`}
        style={protectedStyle}
        {...rest}
        role="img"
        aria-label={alt || 'No photo'}
      >
        <User className="w-1/3 h-1/3 min-w-[1rem] min-h-[1rem] max-w-[3rem] max-h-[3rem]" strokeWidth={1.5} />
      </div>
    )
  }

  return didError ? (
    <div
      className={`inline-flex items-center justify-center bg-[#F3F4F6] text-[#9CA3AF] ${className ?? ''}`}
      style={protectedStyle}
    >
      <User className="w-1/3 h-1/3 min-w-[1rem] min-h-[1rem] max-w-[3rem] max-h-[3rem]" strokeWidth={1.5} />
      <img src={ERROR_IMG_SRC} alt="" className="hidden" data-original-url={src} {...rest} />
    </div>
  ) : (
    <img
      src={src}
      alt={alt}
      className={className}
      style={protectedStyle}
      loading={rest.loading || 'lazy'}
      decoding={rest.decoding || 'async'}
      draggable={false}
      {...rest}
      onContextMenu={handleContextMenu}
      onDragStart={handleDragStart}
      onError={handleError}
    />
  )
}
