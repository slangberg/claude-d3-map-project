"use client";

import { useEffect, useRef, useCallback } from "react";
import { select } from "d3-selection";
import { zoom, zoomIdentity, ZoomBehavior, ZoomTransform } from "d3-zoom";
import { transition } from "d3-transition";

interface UseD3ZoomOptions {
  onTransformChange?: (transform: ZoomTransform) => void;
}

export function useD3Zoom(
  svgRef: React.RefObject<SVGSVGElement | null>,
  options?: UseD3ZoomOptions
) {
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svgEl = select(svgRef.current);

    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 8])
      .clickDistance(4)
      // Don't start a pan when pressing on a pin that's being dragged
      .filter((event) => {
        if ((event.ctrlKey && event.type !== "wheel") || event.button) return false;
        if (event.type === "wheel") return true;
        return !(event.target as Element | null)?.closest?.("[data-pin-drag]");
      })
      .on("zoom", (event) => {
        select(svgRef.current!)
          .select<SVGGElement>("#zoom-group")
          .attr("transform", event.transform.toString());
        // Pins read this to counter-scale, so they shrink as the map zooms in
        svgRef.current!.style.setProperty("--zoom-k", String(event.transform.k));
        options?.onTransformChange?.(event.transform);
      });

    svgEl.call(zoomBehavior);
    zoomBehaviorRef.current = zoomBehavior;

    return () => {
      svgEl.on(".zoom", null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svgRef]);

  const zoomIn = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const t = transition().duration(200);
    select(svgRef.current).transition(t).call(zoomBehaviorRef.current.scaleBy, 1.3);
  }, [svgRef]);

  const zoomOut = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const t = transition().duration(200);
    select(svgRef.current).transition(t).call(zoomBehaviorRef.current.scaleBy, 1 / 1.3);
  }, [svgRef]);

  const resetZoom = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const t = transition().duration(300);
    select(svgRef.current).transition(t).call(zoomBehaviorRef.current.transform, zoomIdentity);
  }, [svgRef]);

  const pan = useCallback(
    (dx: number, dy: number) => {
      if (!svgRef.current || !zoomBehaviorRef.current) return;
      const t = transition().duration(100);
      select(svgRef.current).transition(t).call(zoomBehaviorRef.current.translateBy, dx, dy);
    },
    [svgRef]
  );

  const centerOn = useCallback(
    (contentX: number, contentY: number, scale = 2) => {
      if (!svgRef.current || !zoomBehaviorRef.current) return;
      const vb = svgRef.current.viewBox.baseVal;
      // Build a transform that places contentX,contentY at the viewport center
      const newTransform = zoomIdentity
        .scale(scale)
        .translate(vb.width / (2 * scale) - contentX, vb.height / (2 * scale) - contentY);
      const t = transition().duration(500);
      select(svgRef.current)
        .transition(t)
        .call(zoomBehaviorRef.current.transform, newTransform);
    },
    [svgRef]
  );

  return { zoomIn, zoomOut, resetZoom, pan, centerOn };
}
