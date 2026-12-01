import { type SVGProps, createElement, forwardRef } from "react";

export interface SaqrIconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  title?: string;
}

/** Create a typed, accessible React component for a canonical Saqr icon. */
export function createSaqrIcon(displayName: string, body: string) {
  const Component = forwardRef<SVGSVGElement, SaqrIconProps>(
    ({ size = 24, color = "currentColor", strokeWidth = 1.75, title, ...rest }, ref) => {
      const hasLabel = Boolean(rest["aria-label"] || rest["aria-labelledby"] || title);
      const innerHtml = title
        ? `<title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</title>${body}`
        : body;

      return createElement("svg", {
        ref,
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: color,
        strokeWidth,
        strokeLinecap: "square",
        strokeLinejoin: "miter",
        "aria-hidden": hasLabel ? undefined : true,
        role: hasLabel ? "img" : undefined,
        ...rest,
        dangerouslySetInnerHTML: { __html: innerHtml },
      });
    },
  );
  Component.displayName = displayName;
  return Component;
}
