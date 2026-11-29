"use client";

import { useRef, useCallback } from "react";
import { pointer } from "d3-selection";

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
      const vb = svg.viewBox.baseVal;
      const zoomGroup = svg.querySelector<SVGGElement>("#zoom-group");
      if (!zoomGroup) return;

      // Screen → content coords via the group's CTM (accounts for viewBox,
      // preserveAspectRatio letterboxing, and the d3 zoom transform)
      const [contentX, contentY] = pointer(e, zoomGroup);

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
