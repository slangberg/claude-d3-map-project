"use client";

import { useRef, useCallback } from "react";
import { zoomTransform } from "d3-zoom";

interface UsePinDragOptions {
  pinId: string;
  onDragEnd: (pinId: string, xPercent: number, yPercent: number) => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export function usePinDrag({ pinId, onDragEnd, svgRef }: UsePinDragOptions) {
  const dragging = useRef(false);
  const lastPercent = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragging.current = true;
    },
    []
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      if (!dragging.current || !svgRef.current) return;
      e.stopPropagation();

      const svg = svgRef.current;
      const rect = svg.getBoundingClientRect();
      const vb = svg.viewBox.baseVal;
      const t = zoomTransform(svg);

      // Screen → SVG viewBox → invert zoom → content coordinates
      const svgX = ((e.clientX - rect.left) / rect.width) * vb.width;
      const svgY = ((e.clientY - rect.top) / rect.height) * vb.height;
      const contentX = (svgX - t.x) / t.k;
      const contentY = (svgY - t.y) / t.k;

      const xPercent = (contentX / vb.width) * 100;
      const yPercent = (contentY / vb.height) * 100;
      lastPercent.current = { x: xPercent, y: yPercent };

      // Update SVG position directly for smooth dragging (content coords, inside zoom-group)
      e.currentTarget.setAttribute("transform", `translate(${contentX}, ${contentY})`);
    },
    [svgRef]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      if (!dragging.current) return;
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragging.current = false;

      if (lastPercent.current) {
        const clamped = {
          x: Math.max(0, Math.min(100, lastPercent.current.x)),
          y: Math.max(0, Math.min(100, lastPercent.current.y)),
        };
        onDragEnd(pinId, clamped.x, clamped.y);
        lastPercent.current = null;
      }
    },
    [pinId, onDragEnd]
  );

  return { onPointerDown, onPointerMove, onPointerUp };
}
