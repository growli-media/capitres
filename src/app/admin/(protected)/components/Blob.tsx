"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Box = { start: number; size: number; cross: number; crossStart: number };

/**
 * The dark "bubble" behind the open item of a navigation. When the open item changes it first stretches from the
 * old item to the new one (squeezed thin, like a drop of liquid) and then settles into the new item with a small
 * spring. Items carry data-blob-active="true" when open. The root element must already be positioned
 * (relative/fixed) by the caller's className. Ported from the Hussam dashboard's Blob.
 */
export default function Blob({
  axis,
  activeKey,
  children,
  className,
  as: Tag = "div",
  ...rest
}: {
  axis: "x" | "y";
  activeKey: string | null;
  children: ReactNode;
  className?: string;
  as?: "div" | "nav";
} & React.HTMLAttributes<HTMLElement>) {
  const box = useRef<HTMLElement>(null);
  const [shape, setShape] = useState<(Box & { phase: "rest" | "stretch" }) | null>(null);
  const last = useRef<Box | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const settle = useRef<number | undefined>(undefined);

  const measure = (): Box | null => {
    const el = box.current?.querySelector<HTMLElement>('[data-blob-active="true"]');
    if (!el) return null;
    return axis === "y"
      ? { start: el.offsetTop, size: el.offsetHeight, crossStart: el.offsetLeft, cross: el.offsetWidth }
      : { start: el.offsetLeft, size: el.offsetWidth, crossStart: el.offsetTop, cross: el.offsetHeight };
  };

  useLayoutEffect(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(settle.current);
    const next = measure();
    if (!next) {
      last.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- measures the DOM, so state must be set after layout
      setShape(null);
      return;
    }
    const prev = last.current;
    last.current = next;
    if (!prev || (prev.start === next.start && prev.size === next.size)) {
      setShape({ ...next, phase: "rest" });
    } else {
      const start = Math.min(prev.start, next.start);
      const end = Math.max(prev.start + prev.size, next.start + next.size);
      setShape({ ...next, start, size: end - start, phase: "stretch" });
      timer.current = window.setTimeout(() => setShape({ ...next, phase: "rest" }), 170);
    }
    // The rail/bar can still be resizing (sidebar opening); measure once more when it has settled.
    settle.current = window.setTimeout(() => {
      const again = measure();
      if (again) {
        last.current = again;
        setShape({ ...again, phase: "rest" });
      }
    }, 260);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, axis]);

  useLayoutEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(settle.current);
    },
    [],
  );

  const squeeze = shape?.phase === "stretch" ? 0.72 : 1;
  const style: CSSProperties | undefined = shape
    ? axis === "y"
      ? {
          top: shape.start,
          height: shape.size,
          left: shape.crossStart + (shape.cross * (1 - squeeze)) / 2,
          width: shape.cross * squeeze,
        }
      : {
          left: shape.start,
          width: shape.size,
          top: shape.crossStart + (shape.cross * (1 - squeeze)) / 2,
          height: shape.cross * squeeze,
        }
    : undefined;
  const move = axis === "y" ? "top,height,left,width" : "left,width,top,height";

  return (
    <Tag ref={box as React.RefObject<never>} className={className} {...rest}>
      <span
        aria-hidden="true"
        className="admin-blob pointer-events-none absolute rounded-full"
        style={{
          ...style,
          opacity: shape ? 1 : 0,
          transitionProperty: move + ",opacity",
          transitionDuration: shape?.phase === "stretch" ? "170ms" : "340ms",
          transitionTimingFunction:
            shape?.phase === "stretch" ? "cubic-bezier(.4,0,.8,.6)" : "cubic-bezier(.3,1.55,.5,1)",
        }}
      />
      {children}
    </Tag>
  );
}
