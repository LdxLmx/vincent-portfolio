// A file:// parent cannot read the embedded document or listen for its keys.
(() => {
  if (parent === window) return;
  const creativePage = document.currentScript.dataset.page;
  const origin = location.protocol === "file:" ? "*" : location.origin;
  addEventListener("pageshow", () => parent.postMessage({ creativePage }, origin));
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
    e.preventDefault();
    parent.postMessage("creative-close", origin);
  });
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a[data-portfolio-home]");
    if (!link) return;
    e.preventDefault();
    parent.postMessage("creative-close", origin);
  });
})();
