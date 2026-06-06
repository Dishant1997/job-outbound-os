import { describe, expect, it } from "vitest";

import { reconcileStatusFromEventType } from "./message-service";

describe("reconcileStatusFromEventType", () => {
  it("maps reply events to REPLIED", () => {
    expect(reconcileStatusFromEventType("SENT", "reply_received")).toBe(
      "REPLIED",
    );
    expect(reconcileStatusFromEventType("OPENED", "replied")).toBe("REPLIED");
  });

  it("maps opened when not terminal", () => {
    expect(reconcileStatusFromEventType("SENT", "opened")).toBe("OPENED");
    expect(reconcileStatusFromEventType("SENT", "open")).toBe("OPENED");
  });

  it("does not downgrade from REPLIED", () => {
    expect(reconcileStatusFromEventType("REPLIED", "opened")).toBeNull();
  });

  it("maps bounce and failure", () => {
    expect(reconcileStatusFromEventType("SENT", "bounced")).toBe("BOUNCED");
    expect(reconcileStatusFromEventType("SENT", "failed")).toBe("FAILED");
  });
});
