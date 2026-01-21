/**
 * Redirect utilities
 * Provides reusable functions for handling redirects
 */

import { ContinueWith } from "@ory/kratos-client";

/**
 * Handle redirect from continue_with action
 */
export function handleContinueWithRedirect(
  continueWith: ContinueWith[] | undefined,
  router: { push: (path: string) => void },
  defaultPath = "/account"
): boolean {
  if (!continueWith || continueWith.length === 0) {
    router.push(defaultPath);
    return false;
  }

  const continueAction = continueWith[0];
  if (continueAction.action === "redirect_browser_to") {
    const redirectAction = continueAction as {
      action: "redirect_browser_to";
      redirect_browser_to?: string;
    };
    const redirectUrl = redirectAction.redirect_browser_to;
    if (redirectUrl) {
      try {
        const url = new URL(redirectUrl);
        if (url.origin === window.location.origin) {
          router.push(url.pathname + url.search);
        } else {
          window.location.href = redirectUrl;
        }
        return true;
      } catch {
        window.location.href = redirectUrl;
        return true;
      }
    }
  }

  router.push(defaultPath);
  return false;
}
