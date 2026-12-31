import { expect, test } from "@playwright/test";

test("the home page explains the rules and opens a party room", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { name: /Bring the party/ })).toBeVisible();

  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("heading", { name: "How PreskOki works" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("heading", { name: "How PreskOki works" })).toBeHidden();

  await page.getByLabel("Your party name").fill("Host Harper");
  await page.getByRole("button", { name: /Start a party room/ }).click();
  await page.waitForURL(/\/en\/table\/[A-Z]{5}$/);
  await expect(page.getByRole("heading", { name: "Bring the crew" })).toBeVisible();
  await expect(page.getByText("You're hosting — pick a game")).toBeVisible();
  await expect(
    page.locator(".game-picker").getByText("Majority Rules"),
  ).toBeVisible();
});

test("a friend can join a room from a shared link", async ({ browser }) => {
  const hostContext = await browser.newContext();
  const guestContext = await browser.newContext();
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();

  await host.goto("/");
  await host.getByLabel("Your party name").fill("Host Harper");
  await host.getByRole("button", { name: /Start a party room/ }).click();
  await host.waitForURL(/\/en\/table\/[A-Z]{5}$/);
  const inviteUrl = host.url();

  await guest.goto(inviteUrl);
  await expect(guest.getByRole("heading", { name: "You're invited!" })).toBeVisible();
  await guest.getByLabel("Your party name").fill("Guest Guppy");
  await guest.getByRole("button", { name: /Join the room/ }).click();
  await expect(guest.getByRole("heading", { name: "Waiting for Host Harper…" })).toBeVisible();

  await expect(host.getByText("Guest Guppy")).toBeVisible();

  await hostContext.close();
  await guestContext.close();
});

test("french locale and language switching preserve the room", async ({ browser }) => {
  const context = await browser.newContext({ locale: "fr-FR" });
  const page = await context.newPage();

  await page.goto("/");
  await expect(page).toHaveURL(/\/fr$/);
  await expect(page.getByRole("heading", { name: /Ramène la fête/ })).toBeVisible();

  await page.getByRole("button", { name: "Comment ça marche" }).click();
  await expect(
    page.getByRole("heading", { name: "Comment marche PreskOki" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fermer" }).click();

  await page.getByLabel("Ton nom de fête").fill("Hôte Test");
  await page.getByRole("button", { name: /Créer un salon de fête/ }).click();
  await page.waitForURL(/\/fr\/table\/[A-Z]{5}$/);
  const code = page.url().split("/").pop();
  await expect(page.getByRole("heading", { name: "Ramène la troupe" })).toBeVisible();

  await page.locator(".balance-btn").click();
  await expect(page.locator(".ledger-row").first()).toContainText("Pile de bienvenue");
  await page.locator(".dialog-x").click();

  await page.getByRole("link", { name: "Passer en anglais" }).click();
  await page.waitForURL(new RegExp(`/en/table/${code}$`));
  await expect(page.getByRole("heading", { name: "Bring the crew" })).toBeVisible();

  await context.close();
});
