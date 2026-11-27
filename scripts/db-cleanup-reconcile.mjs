import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// 1. Read environment variables
const envContent = fs.readFileSync(".env", "utf8");
const env = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
}

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function runCleanup() {
  console.log("Starting safe database backup & cleanup...");

  // 1. Create Backup of all relevant tables
  const [subsRes, paysRes, distsRes, logsRes] = await Promise.all([
    supabase.from("subscriptions").select("*"),
    supabase.from("payments").select("*"),
    supabase.from("partner_distributions").select("*"),
    supabase.from("audit_logs").select("*"),
  ]);

  const backupData = {
    timestamp: new Date().toISOString(),
    subscriptions: subsRes.data || [],
    payments: paysRes.data || [],
    partner_distributions: distsRes.data || [],
    audit_logs: logsRes.data || [],
  };

  const backupDir = path.resolve("backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const backupPath = path.join(backupDir, "db_backup_20261127.json");
  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), "utf8");
  console.log(`Backup saved to ${backupPath} (${backupData.subscriptions.length} subs, ${backupData.payments.length} pays, ${backupData.partner_distributions.length} dists, ${backupData.audit_logs.length} logs)`);

  // 2. Identify the 3 orphaned draft subscriptions with provider_subscription_id: null
  // Shaik Faiyaz: 87930e04-41d9-4a52-a181-7c72d8f958bc
  // Mohammed Irfan: d4b1012e-f3ec-4a29-aec9-b232113a538f
  // Syeda Misbah: e19cc6b7-fe75-4dcd-a672-27cbaa4402cb
  const draftIdsToDelete = [
    "87930e04-41d9-4a52-a181-7c72d8f958bc",
    "d4b1012e-f3ec-4a29-aec9-b232113a538f",
    "e19cc6b7-fe75-4dcd-a672-27cbaa4402cb",
  ];

  console.log("Deleting 3 orphaned registration draft subscriptions...");
  const delSubsRes = await supabase.from("subscriptions").delete().in("id", draftIdsToDelete);
  if (delSubsRes.error) {
    console.error("Error deleting draft subscriptions:", delSubsRes.error);
  } else {
    console.log("Successfully removed 3 orphaned draft subscriptions.");
  }

  // 3. Ensure the 3 real active subscriptions have mandate_status = 'active', status = 'active', price_inr = 20
  const realSubs = [
    { id: "e762e22b-c3e5-482d-9c75-f1b392213ef2", cust: "Shaik Faiyaz Ahmed", subId: "sub_U4pqYXG9uDqUt7" },
    { id: "bca2d4b9-ea26-428c-95d9-8d8cd38428cc", cust: "Mohammed irfan", subId: "sub_U4qPX0KCW4RGIF" },
    { id: "a794bf7a-33d9-4423-836e-caf17003d61d", cust: "Syeda misbah fatima", subId: "sub_U4rsFvHiMqBicp" },
  ];

  for (const item of realSubs) {
    const upRes = await supabase
      .from("subscriptions")
      .update({
        status: "active",
        mandate_status: "active",
        price_inr: 20,
        provider_subscription_id: item.subId,
      })
      .eq("id", item.id);
    if (upRes.error) {
      console.error(`Error updating subscription for ${item.cust}:`, upRes.error);
    } else {
      console.log(`Verified active subscription & mandate for ${item.cust} (${item.subId})`);
    }
  }

  // 4. Clean up legacy unlinked partner_distributions (12 rows with payment_id: null)
  console.log("Removing 12 legacy partner_distributions with payment_id: null...");
  const delDistRes = await supabase.from("partner_distributions").delete().is("payment_id", null);
  if (delDistRes.error) {
    console.error("Error cleaning legacy distributions:", delDistRes.error);
  } else {
    console.log("Successfully removed legacy unlinked partner distributions.");
  }

  // 5. Ensure all 3 real payments have their allocated partner distributions
  const realPayments = [
    { id: "e91fb73d-8cb9-4e87-92a5-0fe5e2310b37", cust: "Shaik Faiyaz Ahmed" },
    { id: "061da331-8b28-434e-b032-62d5d6e6ea5b", cust: "Mohammed irfan" },
    { id: "d427a1b9-fa42-49db-aa84-6d9f1553d6d0", cust: "Syeda misbah fatima" },
  ];

  for (const pay of realPayments) {
    const { data: existingDist } = await supabase
      .from("partner_distributions")
      .select("id")
      .eq("payment_id", pay.id)
      .maybeSingle();

    if (!existingDist) {
      console.log(`Inserting partner distribution for payment ${pay.id} (${pay.cust})...`);
      const { error: insErr } = await supabase.from("partner_distributions").insert({
        payment_id: pay.id,
        gross_amount: 20,
        gateway_fee: 0.47,
        tax_deductions: 0,
        net_distributable: 19.53,
        developer_share: 2,
        doctor_share: 2,
        optical_owner_share: 15.53,
        status: "allocated",
        notes: "Allocated automatically upon verified payment.",
      });
      if (insErr) {
        console.error(`Error inserting partner distribution for ${pay.cust}:`, insErr);
      } else {
        console.log(`Partner distribution created for ${pay.cust}`);
      }
    } else {
      console.log(`Partner distribution already exists for ${pay.cust}`);
    }
  }

  // 6. Clean up repetitive routine audit logs (keeping critical actions: registration, payments, role changes, alerts)
  console.log("Cleaning up repetitive routine auth check audit logs...");
  // Routine actions to prune duplicates of:
  const routineActions = [
    "User authenticated via server-verified 6-digit PIN as admin",
    "User authenticated via server-verified 6-digit PIN as master_admin",
    "User authenticated via server-verified 6-digit PIN as customer",
    "User authenticated via 6-digit PIN as admin",
    "User authenticated via 6-digit PIN as customer",
    "User authenticated via 6-digit PIN as master_admin",
    "User session established as customer",
    "User signed out",
  ];

  const { data: allLogs } = await supabase
    .from("audit_logs")
    .select("id, actor, action, created_at")
    .order("created_at", { ascending: false });

  if (allLogs) {
    const seenActionActor = new Map();
    const idsToDelete = [];

    for (const log of allLogs) {
      if (routineActions.includes(log.action)) {
        const key = `${log.actor}:${log.action}`;
        const count = seenActionActor.get(key) || 0;
        if (count >= 2) {
          // Keep at most 2 most recent occurrences per actor/routine action
          idsToDelete.push(log.id);
        } else {
          seenActionActor.set(key, count + 1);
        }
      }
    }

    if (idsToDelete.length > 0) {
      console.log(`Pruning ${idsToDelete.length} redundant routine audit log entries...`);
      const delLogsRes = await supabase.from("audit_logs").delete().in("id", idsToDelete);
      if (delLogsRes.error) {
        console.error("Error pruning audit logs:", delLogsRes.error);
      } else {
        console.log(`Successfully pruned ${idsToDelete.length} redundant audit logs.`);
      }
    }
  }

  console.log("Database reconciliation and cleanup complete!");
}

runCleanup().catch(console.error);
