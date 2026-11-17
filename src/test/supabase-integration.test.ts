import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env["VITE_SUPABASE_URL"] || "https://mofgohnpnnlstfddemme.supabase.co";
const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] || "";
const publishableKey =
  process.env["VITE_SUPABASE_ANON_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "";

describe("Live Supabase Integration & RLS Verification", { timeout: 45000 }, () => {
  const adminClient =
    supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey) : null;
  const publicClient =
    supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null;

  async function checkConnectivity(): Promise<boolean> {
    if (!adminClient || !publicClient || !publishableKey) return false;
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/`, {
        method: "HEAD",
        headers: { apikey: publishableKey },
        signal: AbortSignal.timeout(4000),
      });
      return res.status < 500;
    } catch {
      return false;
    }
  }

  it("allows public access to active services, offers, and shop settings", async (ctx) => {
    if (!(await checkConnectivity())) {
      console.warn("Supabase network endpoint unreachable. Skipping live network assertions.");
      ctx.skip();
      return;
    }

    const { data: services, error: sErr } = await publicClient!.from("services").select("*");
    expect(sErr).toBeNull();
    expect(services).toBeDefined();
    expect(services!.length).toBeGreaterThan(0);

    const { data: offers, error: oErr } = await publicClient!.from("offers").select("*");
    expect(oErr).toBeNull();
    expect(offers).toBeDefined();
    expect(offers!.length).toBeGreaterThan(0);

    const { data: settings, error: settErr } = await publicClient!
      .from("shop_settings")
      .select("*");
    expect(settErr).toBeNull();
    expect(settings).toBeDefined();
    expect(settings!.length).toBeGreaterThan(0);
    expect(settings![0].shop_name).toMatch(/OptiCare|NR OPTICALS/);
  }, 45000);

  it("fetches seeded accounts via admin / authorized client", async (ctx) => {
    if (!(await checkConnectivity())) {
      ctx.skip();
      return;
    }

    const { data: accounts, error: aErr } = await adminClient!
      .from("accounts")
      .select("id, mobile, name, role, status");
    expect(aErr).toBeNull();
    expect(accounts).toBeDefined();
    expect(accounts!.length).toBeGreaterThanOrEqual(2);

    const master = accounts!.find((a) => a.id === "master_admin");
    expect(master).toBeDefined();
    expect(master!.role).toBe("master_admin");
    expect(master!.status).toBe("active");
  }, 45000);

  it("performs verified CRUD operations on profiles and prescriptions", async (ctx) => {
    if (!(await checkConnectivity())) {
      ctx.skip();
      return;
    }
    const testEmail = `test_optometrist_${Date.now()}@example.com`;
    const testPhone = `99${Date.now().toString().slice(-8)}`;

    // 1. Create a customer profile
    const { data: profile, error: pErr } = await adminClient!
      .from("profiles")
      .insert({
        name: "Test Customer Profile",
        phone: testPhone,
        email: testEmail,
        city: "Bengaluru",
        role: "customer",
      })
      .select()
      .single();

    expect(pErr).toBeNull();
    expect(profile).toBeDefined();
    expect(profile!.id).toBeDefined();

    // 2. Insert a prescription for this customer
    const { data: rx, error: rxErr } = await adminClient!
      .from("prescriptions")
      .insert({
        customer_id: profile!.id,
        od_sph: -1.75,
        od_cyl: -0.5,
        od_axis: 90,
        os_sph: -1.5,
        os_cyl: -0.25,
        os_axis: 85,
        pd_mm: 62.5,
        notes: "Automated test prescription",
        prescribing_optometrist: "Dr. Verification",
      })
      .select()
      .single();

    expect(rxErr).toBeNull();
    expect(rx).toBeDefined();
    expect(Number(rx!.od_sph)).toBe(-1.75);
    expect(Number(rx!.pd_mm)).toBe(62.5);

    // 3. Clean up test records
    const { error: delErr } = await adminClient!.from("profiles").delete().eq("id", profile!.id);
    expect(delErr).toBeNull();
  }, 45000);
});
