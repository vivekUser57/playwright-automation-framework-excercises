import type { ExpectMatcherState, Locator, MatcherReturnType } from "@playwright/test";
import type { CartPage } from "../pages/CartPage";
import type { CheckoutPage } from "../pages/CheckoutPage";
import type { ProductPage } from "../pages/ProductPage";
import type { CartRow } from "../types/CartRow";
import type { RegisterUser } from "../types/RegisterUser";
import type { AssertionRow } from "../reporting/recorder";
import { compareFields, formatTable, pollUntil, recordAssertions } from "./helpers";

/**
 * Custom web matchers. Each one checks several things at once and,
 * on failure, prints a ✓/✗ table showing exactly which values differ.
 *
 *   await expect(cartPage).toHaveCartProduct({ name, price, quantity: "1" });
 *   await expect(productPage).toShowCompleteProductDetails();
 *   await expect(checkoutPage).toShowAddressOf(registerUser);
 *   await expect(homePage.navHomeLink).toHaveStyles({ color: "#FFA500" }, { name: "Active nav link" });
 */
export const webMatchers = {
  /**
   * The cart has a row for `expected.name` whose columns match `expected`.
   * Only the fields you pass are compared.
   */
  async toHaveCartProduct(
    this: ExpectMatcherState,
    cartPage: CartPage,
    expected: Partial<CartRow> & { name: string },
    options: { timeout?: number } = {},
  ): Promise<MatcherReturnType> {
    const name = "toHaveCartProduct";
    const timeout = options.timeout ?? this.timeout;

    const row = cartPage.getRowByProductName(expected.name);
    const found = await row
      .first()
      .waitFor({ state: "visible", timeout })
      .then(() => true)
      .catch(() => false);

    let checks: AssertionRow[] = [{ path: "row", expected: "present", actual: "missing", pass: false }];
    if (found) {
      const read = async () => compareFields(expected, { ...(await cartPage.getCartRowDetails(expected.name)) });
      checks = await pollUntil(read, (c) => c.every((x) => x.pass) !== this.isNot, timeout);
    }
    const pass = checks.every((c) => c.pass);
    recordAssertions(name, checks);

    return {
      name,
      pass,
      expected,
      message: () =>
        `${this.utils.matcherHint(name, "cartPage", "expected", { isNot: this.isNot })}\n\n` +
        `Cart product "${expected.name}" ${this.isNot ? "should not match" : "does not match"}:\n` +
        formatTable(checks),
    };
  },

  /**
   * Every field of the product information panel is filled in,
   * and the price looks like "Rs. 500".
   */
  async toShowCompleteProductDetails(this: ExpectMatcherState, productPage: ProductPage): Promise<MatcherReturnType> {
    const name = "toShowCompleteProductDetails";
    const rules: Record<string, (value: string | null) => boolean> = {
      name: (v) => !!v,
      category: (v) => !!v,
      price: (v) => !!v && /^Rs\. \d+$/.test(v),
      availability: (v) => !!v,
      condition: (v) => !!v,
      brand: (v) => !!v,
    };

    const read = async () => {
      const details = await productPage.getProductDetails();
      return Object.entries(rules).map(([field, rule]) => {
        const actual = details[field as keyof typeof details];
        return {
          path: field,
          expected: field === "price" ? "Rs. <number>" : "<not empty>",
          actual,
          pass: rule(actual),
        };
      });
    };
    const checks = await pollUntil(read, (c) => c.every((x) => x.pass) !== this.isNot, this.timeout);
    const pass = checks.every((c) => c.pass);
    recordAssertions(name, checks);

    return {
      name,
      pass,
      message: () =>
        `${this.utils.matcherHint(name, "productPage", "", { isNot: this.isNot })}\n\n` +
        `Product details are ${pass ? "complete" : "incomplete"}:\n` +
        formatTable(checks),
    };
  },

  /**
   * Both the delivery and the billing address blocks contain
   * every address field of `user`.
   */
  async toShowAddressOf(this: ExpectMatcherState, checkoutPage: CheckoutPage, user: RegisterUser): Promise<MatcherReturnType> {
    const name = "toShowAddressOf";
    const fields: Record<string, string> = {
      firstName: user.firstName,
      lastName: user.lastName,
      address: user.address,
      city: user.city,
      state: user.state,
      zipcode: user.zipcode,
      country: user.country,
      mobile: user.mobile,
    };

    const read = async () => {
      const blocks = {
        delivery: await checkoutPage.getDeliveryAddressText(),
        billing: await checkoutPage.getBillingAddressText(),
      };
      return Object.entries(blocks).flatMap(([block, text]) =>
        Object.entries(fields).map(([field, value]) => ({
          path: `${block}.${field}`,
          expected: value,
          actual: text.includes(value) ? value : "(not found in block)",
          pass: text.includes(value),
        })),
      );
    };
    const checks = await pollUntil(read, (c) => c.every((x) => x.pass) !== this.isNot, this.timeout);
    const pass = checks.every((c) => c.pass);
    recordAssertions(name, checks);

    return {
      name,
      pass,
      message: () =>
        `${this.utils.matcherHint(name, "checkoutPage", "user", { isNot: this.isNot })}\n\n` +
        `Checkout address for ${user.email}:\n` +
        formatTable(checks),
    };
  },

  /**
   * The element's computed CSS matches every property in `expected`.
   * Colours can be given as hex (#FE980F) and are compared as hex;
   * font-family is compared ignoring quotes and case.
   *
   * @param expected - CSS property → expected value, e.g. { color: "#FE980F", "font-size": "18px" }.
   * @param options.name - Label shown in the report and failure table.
   */
  async toHaveStyles(
    this: ExpectMatcherState,
    locator: Locator,
    expected: Record<string, string>,
    options: { name?: string; timeout?: number } = {},
  ): Promise<MatcherReturnType> {
    const name = "toHaveStyles";
    const label = options.name ?? "element";
    const props = Object.keys(expected);

    const read = async (): Promise<AssertionRow[]> => {
      const actual = await locator
        .first()
        .evaluate((el, list) => {
          const style = getComputedStyle(el);
          return Object.fromEntries(list.map((p) => [p, style.getPropertyValue(p)]));
        }, props)
        .catch(() => ({}) as Record<string, string>);
      return props.map((prop) => {
        const actualValue = normaliseCss(prop, actual[prop] ?? "(not found)");
        const expectedValue = normaliseCss(prop, expected[prop]);
        return { path: `${label} › ${prop}`, expected: expectedValue, actual: actualValue, pass: actualValue === expectedValue };
      });
    };
    const checks = await pollUntil(read, (c) => c.every((x) => x.pass) !== this.isNot, options.timeout ?? this.timeout);
    const pass = checks.every((c) => c.pass);
    recordAssertions(name, checks);

    return {
      name,
      pass,
      expected,
      message: () =>
        `${this.utils.matcherHint(name, "locator", "styles", { isNot: this.isNot })}\n\n` +
        `Styles of "${label}" ${pass ? "match" : "do not match"}:\n` +
        formatTable(checks),
    };
  },
};

/**
 * Puts CSS values in a comparable form:
 *   colours      rgb(254, 152, 15) / #fe980f  →  #FE980F   (fully transparent → "transparent")
 *   font-family  "Roboto", sans-serif         →  roboto, sans-serif
 */
function normaliseCss(prop: string, value: string): string {
  const v = value.trim();
  if (/color/i.test(prop)) return toHex(v);
  if (prop === "font-family") return v.replace(/["']/g, "").replace(/\s*,\s*/g, ", ").toLowerCase();
  return v;
}

function toHex(color: string): string {
  const rgb = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/i);
  if (rgb) {
    if (rgb[4] !== undefined && Number(rgb[4]) === 0) return "transparent";
    return "#" + rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const full = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return "#" + full.toUpperCase();
  }
  return color;
}
