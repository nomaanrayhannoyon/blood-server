import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import "dotenv/config";

const BASE = process.env.API_BASE_URL || "http://127.0.0.1:5000";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/vitaldrop";
const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const adminEmail = `test-admin-${suffix}@vitaldrop.test`;
const donorEmail = `test-donor-${suffix}@vitaldrop.test`;
const createdUserIds = [];
let adminCookie = "";
let donorCookie = "";

async function req(method, path, body, cookie = "") {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const setCookie = res.headers.get("set-cookie");
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, setCookie, cors: res.headers.get("access-control-allow-origin") };
}

before(async () => {
  await mongoose.connect(MONGODB_URI);
  const admin = await req("POST", "/api/auth/register", {
    fullName: "Integration Admin", email: adminEmail,
    password: "password123", confirmPassword: "password123",
    bloodGroup: "A+", district: "Dhaka", upazila: "Dhaka",
  });
  assert.equal(admin.status, 201);
  adminCookie = admin.setCookie.split(";")[0];
  createdUserIds.push(admin.json.user.id);
  await mongoose.connection.db.collection("users").updateOne(
    { _id: new mongoose.Types.ObjectId(admin.json.user.id) }, { $set: { role: "admin" } }
  );

  const donor = await req("POST", "/api/auth/register", {
    fullName: "Integration Donor", email: donorEmail,
    password: "password123", confirmPassword: "password123",
    bloodGroup: "O+", district: "Chittagong", upazila: "Chattogram",
  });
  assert.equal(donor.status, 201);
  donorCookie = donor.setCookie.split(";")[0];
  createdUserIds.push(donor.json.user.id);
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    const ids = createdUserIds.map((id) => new mongoose.Types.ObjectId(id));
    await mongoose.connection.db.collection("users").deleteMany({ _id: { $in: ids } });
    await mongoose.connection.db.collection("donationrequests").deleteMany({ createdBy: { $in: ids } });
    await mongoose.disconnect();
  }
});

test("health endpoint reports MongoDB connected", async () => {
  const r = await req("GET", "/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.json.database, "connected");
  assert.equal(r.cors, "http://localhost:3000");
});

test("registration rejects mismatched passwords and duplicate email", async () => {
  const mismatch = await req("POST", "/api/auth/register", {
    fullName: "Bad User", email: `bad-${suffix}@vitaldrop.test`,
    password: "password123", confirmPassword: "different",
  });
  assert.equal(mismatch.status, 400);
  assert.match(mismatch.json.message, /do not match/i);

  const duplicate = await req("POST", "/api/auth/register", {
    fullName: "Duplicate", email: donorEmail,
    password: "password123", confirmPassword: "password123",
  });
  assert.equal(duplicate.status, 409);
});

test("login rejects bad password, accepts valid password and persists session", async () => {
  const bad = await req("POST", "/api/auth/login", { email: donorEmail, password: "wrong" });
  assert.equal(bad.status, 401);

  const good = await req("POST", "/api/auth/login", { email: donorEmail, password: "password123" });
  assert.equal(good.status, 200);
  const cookie = good.setCookie.split(";")[0];
  assert.ok(good.setCookie.includes("HttpOnly"));

  const me1 = await req("GET", "/api/auth/me", null, cookie);
  const me2 = await req("GET", "/api/auth/me", null, cookie);
  assert.equal(me1.status, 200);
  assert.equal(me2.status, 200);
  assert.equal(me1.json.user.email, donorEmail);
});

test("role-based authorization and blocked user restrictions", async () => {
  assert.equal((await req("GET", "/api/users", null, donorCookie)).status, 403);
  assert.equal((await req("GET", "/api/statistics", null, donorCookie)).status, 403);
  assert.equal((await req("GET", "/api/users", null, adminCookie)).status, 200);
  assert.equal((await req("GET", "/api/statistics", null, adminCookie)).status, 200);

  const target = createdUserIds[1];
  const blocked = await req("PATCH", `/api/users/${target}/block`, { isBlocked: true }, adminCookie);
  assert.equal(blocked.status, 200);
  assert.equal(blocked.json.user.isBlocked, true);
  assert.equal(
    (await req("POST", "/api/donation-requests", {
      title: "Blocked attempt", bloodGroup: "O+", district: "Dhaka", upazila: "Dhaka",
    }, donorCookie)).status,
    403
  );
  assert.equal((await req("POST", "/api/auth/login", { email: donorEmail, password: "password123" })).status, 403);

  const unblocked = await req("PATCH", `/api/users/${target}/block`, { isBlocked: false }, adminCookie);
  assert.equal(unblocked.status, 200);
  assert.equal(unblocked.json.user.isBlocked, false);

  const roleChange = await req("PATCH", `/api/users/${target}/role`, { role: "volunteer" }, adminCookie);
  assert.equal(roleChange.status, 200);
  assert.equal(roleChange.json.user.role, "volunteer");

  const restore = await req("PATCH", `/api/users/${target}/role`, { role: "donor" }, adminCookie);
  assert.equal(restore.status, 200);
  assert.equal(restore.json.user.role, "donor");
});

test("donation request CRUD, filtering, pagination and status transition rules", async () => {
  const created = await req("POST", "/api/donation-requests", {
    title: "Integration blood need", description: "Urgent", bloodGroup: "AB+",
    unitsNeeded: 2, district: "Dhaka", upazila: "Dhaka",
  }, donorCookie);
  assert.equal(created.status, 201);
  const id = created.json.request.id;
  assert.ok(id);

  const filtered = await req("GET", "/api/donation-requests?bloodGroup=AB%2B&status=pending&page=1&limit=5");
  assert.equal(filtered.status, 200);
  assert.ok(filtered.json.requests.some((r) => r.id === id));
  assert.equal(typeof filtered.json.totalPages, "number");

  // Owner cannot jump straight from pending to done
  const illegal = await req("PATCH", `/api/donation-requests/${id}`, { status: "done" }, donorCookie);
  assert.equal(illegal.status, 403);

  // Admin can update status
  const adminUpdate = await req("PATCH", `/api/donation-requests/${id}`, { status: "inProgress" }, adminCookie);
  assert.equal(adminUpdate.status, 200);
  assert.equal(adminUpdate.json.request.status, "inProgress");

  const done = await req("PATCH", `/api/donation-requests/${id}`, { status: "done" }, adminCookie);
  assert.equal(done.status, 200);
  assert.equal(done.json.request.status, "done");

  const reopen = await req("PATCH", `/api/donation-requests/${id}`, { status: "pending" }, donorCookie);
  assert.equal(reopen.status, 403);

  const deleted = await req("DELETE", `/api/donation-requests/${id}`, null, adminCookie);
  assert.equal(deleted.status, 200);
});

test("donor search and chatbot endpoints", async () => {
  const search = await req("GET", "/api/donors/search?bloodGroup=O%2B&district=Chittagong&page=1&limit=5");
  assert.equal(search.status, 200);
  assert.ok(search.json.donors.some((d) => d.email === donorEmail));

  const chat = await req("POST", "/api/chatbot/message", { content: "Tell me about eligibility" });
  assert.equal(chat.status, 200);
  assert.match(chat.json.message, /eligibility/i);
  assert.match(chat.json.message, /Disclaimer/i);

  const history = await req("GET", "/api/chatbot/history");
  assert.equal(history.status, 200);
  assert.ok(Array.isArray(history.json.history));
});

test("payment security: auth required, validation, missing Stripe credentials and webhook signature", async () => {
  assert.equal((await req("POST", "/api/payments/checkout", { amount: 10 })).status, 401);

  const badAmount = await req("POST", "/api/payments/checkout", { amount: -5 }, donorCookie);
  assert.equal(badAmount.status, 400);

  const checkout = await req("POST", "/api/payments/checkout", { amount: 10 }, donorCookie);
  // With placeholder STRIPE_SECRET_KEY the server returns 503; with a real key it returns 200 + URL.
  assert.ok([200, 503].includes(checkout.status));
  if (checkout.status === 503) {
    assert.match(checkout.json.message, /STRIPE_SECRET_KEY/);
  } else {
    assert.ok(checkout.json.url?.startsWith("https://checkout.stripe.com/"));
  }

  const webhook = await req("POST", "/api/payments/webhook", { type: "checkout.session.completed" });
  assert.equal(webhook.status, 400);
  assert.match(webhook.json.message, /signature/i);
});
