import React, { useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import { dragCardPosition } from '../workspace/boardLayout.mjs';

export default function BoardModule({ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate, className = '', children }) {
  const { x, y, width, height, minWidth, minHeight } = layout;
  const drag = useRef(null);
  const [preview, setPreview] = useState(null);

  function startDrag(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    onActivate();
    if (isPinned || !event.target.closest('.tracker-header') ||
      event.target.closest('button, input, select, textarea, summary')) return;
    const card = event.currentTarget;
    const board = card.parentElement;
    drag.current = {
      pointerId: event.pointerId,
      from: { x, y },
      clientX: event.clientX,
      clientY: event.clientY,
      limits: { x: board.clientWidth - card.offsetWidth, y: board.clientHeight - card.offsetHeight },
    };
    event.preventDefault();
    card.setPointerCapture(event.pointerId);
  }

  function draggedPosition(event) {
    if (drag.current?.pointerId !== event.pointerId) return null;
    const { from, clientX, clientY, limits } = drag.current;
    return dragCardPosition(from, event.clientX - clientX, event.clientY - clientY, limits, snapToGrid ? 50 : 1);
  }

  function cancelDrag(event) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setPreview(null);
  }

  return (
    <Rnd
      className={['module-card', isMinimized && 'minimized', className].filter(Boolean).join(' ')}
      style={{ display: 'flex', zIndex: front ? 2 : 1 }}
      position={preview || { x, y }}
      size={{ width, height }}
      minWidth={minWidth}
      minHeight={minHeight}
      bounds="parent"
      disableDragging
      onPointerDown={startDrag}
      onPointerMove={event => {
        const position = draggedPosition(event);
        if (position) setPreview(position);
      }}
      onPointerUp={event => {
        const position = draggedPosition(event);
        if (!position) return;
        if (position.x !== x || position.y !== y) setLayout(position);
        cancelDrag(event);
      }}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      onResizeStop={(_, direction, element, delta, position) => setLayout({
        width: element.style.width,
        height: element.style.height,
        x: position.x,
        y: position.y,
      })}
    >
      {children}
    </Rnd>
  );
}
