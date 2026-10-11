import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "api/axios";
import { createSepayPaymentAPI, postOrderAPI } from "./request";

vi.mock("api/axios", () => ({ default: vi.fn() }));

describe("order analytics attribution header", () => {
  beforeEach(() => axios.mockReset());

  it.each([
    [postOrderAPI, "/order", 1],
    [createSepayPaymentAPI, "/payment/create", 0],
  ])("keeps idempotency and adds the optional signed analytics token", async (request, url, callIndex) => {
    await request({ products: [] }, "idem-1", "server-issued-token");

    expect(axios.mock.calls[callIndex][0]).toEqual(expect.objectContaining({
      url,
      headers: expect.objectContaining({
        "X-Idempotency-Key": "idem-1",
        "X-Analytics-Token": "server-issued-token",
      }),
    }));
  });

  it("omits analytics attribution when tracking is disabled", async () => {
    await postOrderAPI({ products: [] }, "idem-2", null);
    expect(axios.mock.calls[1][0].headers).not.toHaveProperty("X-Analytics-Token");
  });

  it("prepares an opaque HttpOnly guest binding before COD checkout", async () => {
    await postOrderAPI({ products: [] }, "idem-3", null);

    expect(axios.mock.calls[0][0]).toEqual({
      url: "/guest-checkout/binding",
      method: "POST",
    });
    expect(axios.mock.calls[1][0].url).toBe("/order");
  });
});
