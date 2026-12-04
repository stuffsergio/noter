import Lenis from "lenis";

export function scrollToWaitlist() {
  const focusEmail = () => {
    document.getElementById("waitlist-email")?.focus({ preventScroll: true });
  };
  const lenis = Lenis.get(document.documentElement);
  if (lenis) {
    lenis.scrollTo("#inicio", { onComplete: focusEmail });
    return;
  }
  document.getElementById("inicio")?.scrollIntoView();
  focusEmail();
}
