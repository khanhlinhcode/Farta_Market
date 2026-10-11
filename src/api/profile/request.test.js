import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "api/axios";
import { updateProfileAPI, updateProfilePasswordAPI } from "./request";

vi.mock("api/axios", () => ({ default: vi.fn() }));

describe("profile canonical contracts", () => {
  beforeEach(() => axios.mockReset());

  it("updates profile through PATCH", async () => {
    await updateProfileAPI({ name: "Linh" });

    expect(axios).toHaveBeenCalledWith({
      url: "/profile",
      method: "PATCH",
      data: { name: "Linh" },
    });
  });

  it("changes password through the canonical endpoint", async () => {
    const data = { current_password: "old", new_password: "new" };
    await updateProfilePasswordAPI(data);

    expect(axios).toHaveBeenCalledWith({
      url: "/profile/password",
      method: "PATCH",
      data,
    });
  });
});
