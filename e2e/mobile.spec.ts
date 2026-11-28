import { test, expect } from "@playwright/test";

const profile = {
  id: 1,
  name: "Admin Demo",
  email: "admin@example.test",
  roles: ["admin"],
  permissions: [
    "dashboard.view",
    "dashboard.activity.view",
    "approvals.inbox.view",
    "approvals.decide",
    "requests.view-own",
    "requests.create",
    "request-types.view",
    "request-types.create",
    "request-types.update",
    "request-types.manage-status",
    "workflows.view",
    "workflows.create",
    "workflows.update",
    "workflows.manage",
    "workflows.publish",
    "users.view",
    "departments.view",
    "audit.view",
  ],
};

async function mockSession(
  page: import("@playwright/test").Page,
  sessionProfile = profile,
) {
  await page.route(/\/api\/v1\/auth\/me(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: sessionProfile }),
    }),
  );
  await page.route(/\/api\/v1\/notifications\/unread-count(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { count: 2 } }),
    }),
  );
}

async function expectNoPageHorizontalScroll(
  page: import("@playwright/test").Page,
) {
  const sizes = await page.evaluate(() => ({
    viewport: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  expect(sizes.documentWidth).toBeLessThanOrEqual(sizes.viewport);
}

test("dashboard fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/dashboard\/summary(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          unread_notifications: 2,
          requester: {
            draft: 1,
            pending_approval: 1,
            revision_required: 0,
            completed: 2,
            rejected: 0,
            cancelled: 0,
            total: 4,
          },
          approver: { pending_count: 1, decided_last_7_days: 3 },
          admin: {
            requests_total: 10,
            requests_pending: 2,
            active_workflows: 1,
            active_request_types: 2,
          },
          auditor: { events_last_24h: 5, events_total: 25 },
        },
      }),
    }),
  );
  await page.route(/\/api\/v1\/dashboard\/recent-activity(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    }),
  );

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Halo, Admin Demo" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("audit logs page fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/audit-logs(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            id: 1,
            actor: { id: 1, name: "Admin Demo" },
            action: "auth.login",
            target: { resource_type: "user", resource_id: 1 },
            result: "success",
            old_values: null,
            new_values: null,
            metadata: null,
            request_id: null,
            correlation_id: "req_01DEMO",
            ip_address: "127.0.0.1",
            created_at: "2026-11-26T02:00:00Z",
          },
        ],
        meta: { current_page: 1, per_page: 15, total: 1, last_page: 1 },
      }),
    }),
  );

  await page.goto("/admin/audit-logs");
  await expect(page.getByRole("heading", { name: "Audit Log", level: 2 })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("approval inbox fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/approvals\/inbox(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        meta: { current_page: 1, per_page: 15, total: 0, last_page: 1 },
      }),
    }),
  );

  await page.goto("/approvals");
  await expect(page.getByRole("heading", { name: "Persetujuan saya" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("approval detail fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/approvals\/501(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: 501,
          request_id: 104,
          cycle_number: 1,
          status: "pending",
          assigned_at: "2026-11-26T01:00:00Z",
          due_at: null,
          decision_comment: null,
          step: {
            id: 1,
            step_order: 1,
            step_name: "Persetujuan Atasan",
            approver_type: "specific_user",
          },
          request: {
            id: 104,
            request_number: "FO-2026-000104",
            title: "Permintaan laptop",
            status: "pending_approval",
            requester: { id: 12, name: "Budi Santoso" },
            request_type: { id: 4, name: "Permintaan Perangkat" },
            workflow_version: { id: 8, version_number: 1 },
            current_cycle: 1,
            form_data: { device_name: "Laptop" },
            form_schema_snapshot: {
              version: 1,
              fields: [
                { key: "device_name", label: "Nama perangkat", type: "text" },
              ],
            },
            submissions: [],
            created_at: "2026-11-26T00:50:00Z",
            submitted_at: "2026-11-26T01:00:00Z",
          },
          history: [],
        },
      }),
    }),
  );
  await page.route(/\/api\/v1\/requests\/104\/timeline(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    }),
  );

  await page.goto("/approvals/501");
  await expect(page.getByRole("heading", { name: "Detail Persetujuan" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("request detail fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/requests\/104(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: 104,
          request_number: "FO-2026-000104",
          title: "Permintaan laptop",
          status: "pending_approval",
          requester: { id: 12, name: "Budi Santoso" },
          request_type: { id: 4, name: "Permintaan Perangkat" },
          workflow_version: { id: 8, version_number: 1 },
          current_cycle: 1,
          form_data: { device_name: "Laptop" },
          form_schema_snapshot: {
            version: 1,
            fields: [
              { key: "device_name", label: "Nama perangkat", type: "text" },
            ],
          },
          submissions: [],
          created_at: "2026-11-26T00:50:00Z",
          submitted_at: "2026-11-26T01:00:00Z",
        },
      }),
    }),
  );
  await page.route(/\/api\/v1\/requests\/104\/timeline(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    }),
  );

  await page.goto("/requests/104");
  await expect(page.getByRole("heading", { name: "Detail Permintaan" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("request type editor fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/request-types(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], meta: { total: 0 } }),
    }),
  );

  await page.goto("/admin/request-types");
  await expect(page.getByRole("heading", { name: "Jenis Permintaan", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Belum ada jenis permintaan" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("workflow editor fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page);
  await page.route(/\/api\/v1\/workflows(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], meta: { total: 0 } }),
    }),
  );
  await page.route(/\/api\/v1\/request-types(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], meta: { total: 0 } }),
    }),
  );
  await page.route(/\/api\/v1\/users(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], meta: { total: 0 } }),
    }),
  );
  await page.route(/\/api\/v1\/departments(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], meta: { total: 0 } }),
    }),
  );

  await page.goto("/admin/workflows");
  await expect(page.getByRole("heading", { name: "Workflow", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Belum ada workflow" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("automation administration fits 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockSession(page, {
    ...profile,
    permissions: [
      ...profile.permissions,
      "automation.view",
      "automation.manage",
      "automation.executions.view",
    ],
  });
  await page.route(/\/api\/v1\/automation-rules(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        meta: { current_page: 1, per_page: 15, total: 0, last_page: 1 },
      }),
    }),
  );
  await page.route(/\/api\/v1\/automation-executions(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        meta: { current_page: 1, per_page: 15, total: 0, last_page: 1 },
      }),
    }),
  );

  await page.goto("/admin/automation");
  await expect(page.getByRole("heading", { name: "Otomasi", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Belum ada aturan" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Belum ada eksekusi" })).toBeVisible();
  await expectNoPageHorizontalScroll(page);
});

test("request type creation uses the API schema and Sanctum CSRF token", async ({
  page,
}) => {
  await mockSession(page);
  let createdPayload: Record<string, unknown> | null = null;
  let xsrfHeader: string | undefined;
  const createdType = {
    id: 44,
    name: "Perangkat",
    slug: "perangkat",
    description: null,
    is_active: true,
    form_schema: {
      version: 1,
      fields: [
        {
          key: "device_name",
          label: "Nama perangkat",
          type: "text",
          required: true,
        },
      ],
    },
  };

  await page.route(/\/sanctum\/csrf-cookie$/, (route) =>
    route.fulfill({
      status: 204,
      headers: {
        "Set-Cookie": "XSRF-TOKEN=csrf-demo; Path=/; SameSite=Lax",
      },
    }),
  );
  await page.route(/\/api\/v1\/request-types(?:\?.*)?$/, async (route) => {
    if (route.request().method() === "POST") {
      createdPayload = await route.request().postDataJSON();
      xsrfHeader = route.request().headers()["x-xsrf-token"];
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ data: createdType }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [createdType], meta: { total: 1 } }),
    });
  });

  await page.goto("/admin/request-types");
  await page.getByRole("button", { name: "Buat baru" }).click();
  await page.getByLabel(/^Nama/).fill("Perangkat");
  await page.getByLabel(/^Slug/).fill("perangkat");
  await page.getByRole("button", { name: "Tambah field" }).click();
  await page.getByLabel(/Key internal/).fill("device_name");
  await page.getByLabel(/^Label/).fill("Nama perangkat");
  await page.getByRole("button", { name: "Buat jenis permintaan" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Jenis permintaan berhasil dibuat.",
  );

  expect(xsrfHeader).toBe("csrf-demo");
  expect(createdPayload).toMatchObject({
    name: "Perangkat",
    slug: "perangkat",
    form_schema: {
      version: 1,
      fields: [
        {
          key: "device_name",
          label: "Nama perangkat",
          type: "text",
          required: false,
        },
      ],
    },
  });
  expect(JSON.stringify(createdPayload)).not.toContain("helper_text");
});
