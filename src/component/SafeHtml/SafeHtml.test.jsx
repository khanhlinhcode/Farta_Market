import "@testing-library/jest-dom/vitest";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SafeHtml from ".";

describe("SafeHtml", () => {
  it("keeps safe product markup and removes executable XSS content", () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const { container } = render(
      <SafeHtml
        html={'<strong>Cam</strong><img src="x" onerror="window.evil=1"><script>window.evil=2</script>'}
      />
    );

    expect(container.querySelector("strong")).toHaveTextContent("Cam");
    expect(container.querySelector("img")).not.toHaveAttribute("onerror");
    expect(container.querySelector("script")).not.toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it("strips javascript: protocol", () => {
    const { container } = render(
      <SafeHtml html={'<a href="javascript:window.evil=1">click</a>'} />
    );
    const link = container.querySelector("a");

    expect(link?.href).not.toMatch(/^javascript:/i);
  });

  it("strips iframe tags", () => {
    const { container } = render(
      <SafeHtml html={'<iframe src="https://example.com"></iframe>'} />
    );

    expect(container.querySelector("iframe")).toBeNull();
  });

  it("removes executable SVG and MathML payloads", () => {
    const { container } = render(
      <SafeHtml
        html={
          '<svg><g onload="window.evil=1"></g><script>window.evil=2</script></svg>' +
          '<math><mi xlink:href="javascript:window.evil=3">x</mi></math>'
        }
      />
    );

    expect(container.querySelector("svg")).toBeNull();
    expect(container.querySelector("math")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toMatch(/javascript:|onload=/i);
  });

  it("does not revive executable markup from malformed nesting", () => {
    const { container } = render(
      <SafeHtml
        html={
          '<table><tbody><tr><td><style><!--</style>' +
          '<img src="x" onerror="window.evil=1">--></td></tr></tbody></table>'
        }
      />
    );

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect(container.innerHTML).not.toMatch(/window\.evil/i);
  });

  it("ignores polluted inherited sanitizer configuration", () => {
    Object.defineProperty(Object.prototype, "ALLOWED_TAGS", {
      configurable: true,
      value: ["script", "img"],
    });

    try {
      const { container } = render(
        <SafeHtml html={'<script>window.evil=1</script><img src="x" onerror="window.evil=2">'} />
      );

      expect(container.querySelector("script")).toBeNull();
      expect(container.querySelector("[onerror]")).toBeNull();
    } finally {
      delete Object.prototype.ALLOWED_TAGS;
    }
  });

  it("neutralizes DOM clobbering names", () => {
    const { container } = render(
      <SafeHtml
        html={
          '<form id="attributes"><input name="__proto__"></form>' +
          '<a id="constructor" name="prototype" href="/safe">safe</a>'
        }
      />
    );

    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector('[name="__proto__"]')).toBeNull();
    expect(container.querySelector('[id="constructor"]')).toBeNull();
    expect(container.querySelector('[name="prototype"]')).toBeNull();
  });
});
