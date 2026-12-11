import { test, expect, CONTACT_ENDPOINT } from "./fixtures.js";

// FRONTEND MOCKED CONTRACT TESTS — NOT LIVE BACKEND VERIFICATION.
// Every request to the contact endpoint is answered inside the browser by page.route();
// nothing reaches the production Contact API. The network guard in fixtures.js aborts and
// fails the test on any other external request. Contact details are synthetic.

const SYNTHETIC = {
  name: "Test Visitor",
  email: "visitor@example.test",
  message: "Synthetic message from an automated frontend test.",
};

async function fillForm(form) {
  await form.getByLabel("Name").fill(SYNTHETIC.name);
  await form.getByLabel("Email").fill(SYNTHETIC.email);
  await form.getByLabel("Your Message").fill(SYNTHETIC.message);
}

async function mockContact(page, handler) {
  const calls = [];
  await page.route(CONTACT_ENDPOINT, async (route) => {
    calls.push(route.request().postDataJSON());
    await handler(route);
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/#contact");
});

test("success: sends the existing fields once and resets the form", async ({ page }) => {
  const calls = await mockContact(page, (route) =>
    route.fulfill({ status: 201, json: { status: "success", message: "Message sent successfully" } }));
  const form = page.locator("#contact form");
  await fillForm(form);
  await form.getByRole("button", { name: /Send message/ }).click();

  await expect(form.getByRole("status")).toHaveText("Message sent. We’ll be in touch.");
  expect(calls).toEqual([{ ...SYNTHETIC, phoneNumber: "" }]);
  await expect(form.getByLabel("Name")).toHaveValue("");
  await expect(form.getByLabel("Your Message")).toHaveValue("");
});

test("server error: shows the server message and keeps the input", async ({ page }) => {
  await mockContact(page, (route) =>
    route.fulfill({ status: 500, json: { status: "error", message: "Mocked server failure." } }));
  const form = page.locator("#contact form");
  await fillForm(form);
  await form.getByRole("button", { name: /Send message/ }).click();

  await expect(form.getByRole("status")).toHaveText("Mocked server failure.");
  await expect(form.getByLabel("Name")).toHaveValue(SYNTHETIC.name);
  await expect(form.getByLabel("Your Message")).toHaveValue(SYNTHETIC.message);
  await expect(form.getByRole("button", { name: /Send message/ })).toBeEnabled();
});

test("non-success body: a 200 without status success is not treated as success", async ({ page }) => {
  await mockContact(page, (route) => route.fulfill({ status: 200, json: { status: "fail" } }));
  const form = page.locator("#contact form");
  await fillForm(form);
  await form.getByRole("button", { name: /Send message/ }).click();

  await expect(form.getByRole("status")).toHaveText("Your message could not be sent. Please try again.");
  await expect(form.getByLabel("Email")).toHaveValue(SYNTHETIC.email);
});

test("network failure: shows the connection message and keeps the input", async ({ page }) => {
  await mockContact(page, (route) => route.abort("failed"));
  const form = page.locator("#contact form");
  await fillForm(form);
  await form.getByRole("button", { name: /Send message/ }).click();

  await expect(form.getByRole("status")).toHaveText("We couldn’t reach the server. Please try again.");
  await expect(form.getByLabel("Name")).toHaveValue(SYNTHETIC.name);
});

test("duplicate submission: only one request while a submission is pending", async ({ page }) => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  const calls = await mockContact(page, async (route) => {
    await pending;
    await route.fulfill({ status: 201, json: { status: "success" } });
  });
  const form = page.locator("#contact form");
  await fillForm(form);
  const button = form.getByRole("button", { name: /Send message|Sending/ });
  await button.click();

  await expect(button).toBeDisabled();
  await expect(button).toHaveText(/Sending…/);
  await expect(form.getByRole("status")).toHaveText("Sending your message…");
  // Bypass the disabled button and submit programmatically twice more: the busy guard must hold.
  await form.evaluate((el) => { el.requestSubmit(); el.requestSubmit(); });
  await expect.poll(() => calls.length).toBe(1);

  release();
  await expect(form.getByRole("status")).toHaveText("Message sent. We’ll be in touch.");
  expect(calls).toHaveLength(1);
});

test("invalid input is stopped by the browser before any request", async ({ page }) => {
  const calls = await mockContact(page, (route) => route.fulfill({ status: 201, json: { status: "success" } }));
  const form = page.locator("#contact form");
  await form.getByLabel("Name").fill("A");
  await form.getByLabel("Email").fill("not-an-email");
  await form.getByLabel("Your Message").fill(SYNTHETIC.message);
  await form.getByRole("button", { name: /Send message/ }).click();

  expect(await form.evaluate((el) => el.checkValidity())).toBe(false);
  await expect(form.locator('[role="status"]')).toHaveText(""); // empty status may be display:none
  expect(calls).toHaveLength(0);
});
