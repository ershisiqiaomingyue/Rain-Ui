import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Slot } from "@radix-ui/react-slot";

/**
 * 气泡提示。
 *
 * 旧写法把气泡宽度直接写成 `360px` 再居中：图标按钮只有 27px 宽，悬停时却弹出
 * 一条 320px 起跳的长条，把旁边的导航项整片盖住——看起来像「hover 区域很大」，
 * 其实是气泡本身太宽。现在气泡宽度由内容决定（上限 320px），位置在挂载后按
 * 实测尺寸摆放，并且真的会翻到下方。
 */
export function Tooltip({ content, children, className = "", asChild = false, anchorElement }: {
  content: string;
  children?: React.ReactNode;
  className?: string;
  asChild?: boolean;
  /** An existing trigger managed by the caller (e.g. delegated tooltip events). */
  anchorElement?: HTMLElement;
}) {
  const id = useId();
  const bubble = useRef<HTMLSpanElement>(null);
  const [anchor, setAnchor] = useState<{ x: number; top: number; bottom: number }>();
  const [position, setPosition] = useState<React.CSSProperties>();

  const show = (event: React.SyntheticEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setAnchor({ x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom });
  };
  const hide = () => {
    setAnchor(undefined);
    setPosition(undefined);
  };
  const hideRef = useRef(hide);
  hideRef.current = hide;

  useLayoutEffect(() => {
    const tip = bubble.current;
    const rect = anchorElement?.getBoundingClientRect();
    const target = rect ? { x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom } : anchor;
    if (!target || !tip) return;
    const { width, height } = tip.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    const left = Math.max(margin, Math.min(target.x - width / 2, window.innerWidth - width - margin));
    const top = target.top > height + gap + margin ? target.top - height - gap : target.bottom + gap;
    setPosition({ left, top });
  }, [anchor, anchorElement, content]);

  useEffect(() => {
    if (!anchorElement) return;
    const attribute = "aria-describedby";
    const read = () => (anchorElement.getAttribute(attribute) || "").split(/\s+/).filter(Boolean);
    anchorElement.setAttribute(attribute, [...read(), id].join(" "));
    return () => {
      const rest = read().filter((item) => item !== id);
      if (rest.length) anchorElement.setAttribute(attribute, rest.join(" "));
      else anchorElement.removeAttribute(attribute);
    };
  }, [anchorElement, id]);

  useEffect(() => {
    if (!anchor) return;
    const onResize = () => hideRef.current();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") hideRef.current(); };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [anchor]);

  const Trigger = asChild ? Slot : "span";
  return (
    <>
    {!anchorElement && <Trigger
      className={asChild ? className || undefined : `ui-tooltip-trigger ${className}`}
      aria-describedby={anchor ? id : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onPointerDown={hide}
    >
      {children}
    </Trigger>}
      {(anchorElement || anchor) && createPortal(
        <span
          ref={bubble}
          id={id}
          role="tooltip"
          className="ui-tooltip"
          style={{ ...position, visibility: position ? undefined : "hidden" }}
        >
          {content}
        </span>,
        document.body,
      )}
    </>
  );
}
