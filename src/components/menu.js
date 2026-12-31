'use client';

import { useId, useRef } from 'react';

// A button that opens a small panel. The popover API gives light dismiss, Escape and the top layer, so it is never clipped.
export function Popover({ trigger, label, className = '', width = 'auto', children }) {
  const id = useId(); const button = useRef(null); const panel = useRef(null);
  function place(event) {
    if (event.newState !== 'open') return;
    const anchor = button.current.getBoundingClientRect(); const { style, offsetHeight, offsetWidth } = panel.current;
    const below = anchor.bottom + 6;
    style.top = `${below + offsetHeight > innerHeight - 8 ? Math.max(8, anchor.top - offsetHeight - 6) : below}px`;
    style.left = `${Math.max(8, Math.min(anchor.right - offsetWidth, innerWidth - offsetWidth - 8))}px`;
    style.opacity = 1; // hidden until placed, so it never flashes in the corner
  }
  return <>
    <button ref={button} className={className} type="button" popoverTarget={id} aria-label={label} title={label}>{trigger}</button>
    <div ref={panel} className="popover" style={{ width }} id={id} popover="auto" onToggle={place} onClick={(event) => { if (event.target.closest('a, [data-close]')) panel.current.hidePopover(); }}>{children}</div>
  </>;
}

export function MenuItem({ icon: Icon, danger, children, ...props }) { return <button className={`menu-item ${danger ? 'menu-item-danger' : ''}`} type="button" data-close {...props}>{Icon && <Icon aria-hidden="true" />}{children}</button>; }
