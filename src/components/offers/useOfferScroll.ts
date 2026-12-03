import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

type ReturnPoint = { href: string; viewportTop: number };
// Restore only entries the visitor left through an offer card, not unrelated pages.
const returnPoints = new Map<string, ReturnPoint>();

export function useOfferCardScroll(href: string) {
  const { key, pathname, search } = useLocation();
  const action = useNavigationType();
  const ref = useRef<HTMLAnchorElement>(null);
  const source = JSON.stringify([key, pathname, search]);

  useLayoutEffect(() => {
    const saved = returnPoints.get(source);
    if (action !== "POP" || saved?.href !== href || !ref.current) return;

    const frame = window.requestAnimationFrame(() => {
      const card = ref.current;
      if (!card || returnPoints.get(source) !== saved) return;
      returnPoints.delete(source);
      const top = window.scrollY + card.getBoundingClientRect().top - saved.viewportTop;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [action, href, source]);

  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || (event.currentTarget.target && event.currentTarget.target !== "_self")) return;
    returnPoints.delete(source);
    returnPoints.set(source, { href, viewportTop: event.currentTarget.getBoundingClientRect().top });
    if (returnPoints.size > 24) {
      const first = returnPoints.keys().next().value;
      if (first !== undefined) returnPoints.delete(first);
    }
  }

  return { ref, onClick };
}

export function useOfferDetailScroll(isLoading: boolean) {
  const { key } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    // A second reset after an asynchronous load also covers native history restoration.
  }, [key, isLoading]);
}
