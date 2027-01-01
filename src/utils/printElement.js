/**
 * Prints one part of the page through a hidden frame, so the sidebar and buttons never reach the
 * paper. `pageStyles` copies the app's stylesheets in; `css` adds print rules such as paper size.
 */
export function printElement(element, { title = "", css = "", pageStyles = false } = {}) {
  if (!element) return;
  const styles = pageStyles
    ? [...document.querySelectorAll('style, link[rel="stylesheet"]')].map((node) => node.outerHTML).join("")
    : "";
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.onload = () => {
    const page = frame.contentWindow;
    page.document.title = title;
    page.onafterprint = () => frame.remove();
    page.focus();
    page.print();
  };
  frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><base href="${document.baseURI}">${styles}<style>${css}</style></head><body>${element.outerHTML}</body></html>`;
  document.body.appendChild(frame);
}
