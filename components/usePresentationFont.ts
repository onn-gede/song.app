"use client";
import { useEffect, useState, type RefObject } from "react";
import { largestPresentationFont } from "@/lib/presentation-fit";
export function usePresentationFont(stage: RefObject<HTMLElement | null>, contents: string[]) {
  const [size, setSize] = useState(0);
  const signature = JSON.stringify(contents);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const texts = JSON.parse(signature) as string[];
    const measure = document.createElement("div");
    Object.assign(measure.style, {
      position: "fixed",
      left: "-20000px",
      top: "0",
      visibility: "hidden",
      pointerEvents: "none",
      fontFamily: "Arial, sans-serif",
      fontWeight: "700",
      lineHeight: "1.14",
      whiteSpace: "pre-wrap",
      overflowWrap: "anywhere",
      letterSpacing: "normal",
      padding: "0",
      margin: "0",
      boxSizing: "border-box",
    });
    document.body.appendChild(measure);
    let frame = 0,
      active = true;
    const fit = () => {
      if (!active) return;
      const width = Math.floor(element.clientWidth),
        height = Math.floor(element.clientHeight);
      if (width < 1 || height < 1) return;
      measure.style.width = `${width}px`;
      setSize(
        largestPresentationFont(
          (candidate) => {
            measure.style.fontSize = `${candidate}px`;
            return texts.every((text) => {
              measure.textContent = text;
              return measure.scrollHeight <= height - 2 && measure.scrollWidth <= width;
            });
          },
          Math.min(512, height / 1.14),
        ),
      );
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    schedule();
    void document.fonts.ready.then(schedule);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      measure.remove();
    };
  }, [stage, signature]);
  return size;
}
