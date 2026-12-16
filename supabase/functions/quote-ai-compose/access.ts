/** New chat is open to valid accounts; legacy modes retain their pilot gate. */
export function quoteAiAccess(opts: {
  switchValue: string | undefined;
  legacyAllowed: boolean;
  platformAccess: boolean;
}) {
  return {
    eligible: opts.switchValue !== "false" && opts.platformAccess,
    legacyEligible: opts.switchValue === "true" && opts.legacyAllowed && opts.platformAccess,
  };
}