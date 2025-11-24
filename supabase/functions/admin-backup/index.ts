import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleError || !roleData || roleData.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Forbidden: Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (action === "export") {
      const backup = await exportAllData(supabase);
      return new Response(JSON.stringify(backup), {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      });
    } else if (action === "import" && req.method === "POST") {
      const backupData = await req.json();
      const result = await importAllData(supabase, backupData);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      });
    } else {
      throw new Error("Invalid action");
    }
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

async function exportAllData(supabase: any) {
  const tables = [
    "profiles",
    "user_roles",
    "income",
    "income_instances",
    "income_owners",
    "expenses",
    "expense_instances",
    "expense_categories",
    "expense_owners",
    "categories",
    "payments",
    "savings_goals",
    "notification_preferences",
  ];

  const backup: any = {
    version: "1.0",
    timestamp: new Date().toISOString(),
    tables: {},
  };

  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select("*");

      if (error) {
        console.error(`Error exporting ${table}:`, error);
        backup.tables[table] = { error: error.message, data: [] };
      } else {
        backup.tables[table] = { data: data || [], count: (data || []).length };
      }
    } catch (err) {
      console.error(`Exception exporting ${table}:`, err);
      backup.tables[table] = { error: String(err), data: [] };
    }
  }

  return backup;
}

async function importAllData(supabase: any, backupData: any) {
  const results: any = {
    success: true,
    imported: {},
    errors: {},
  };

  const tableOrder = [
    "profiles",
    "user_roles",
    "income_owners",
    "expense_owners",
    "expense_categories",
    "categories",
    "income",
    "expenses",
    "income_instances",
    "expense_instances",
    "payments",
    "savings_goals",
    "notification_preferences",
  ];

  for (const table of tableOrder) {
    if (!backupData.tables[table] || !backupData.tables[table].data) {
      continue;
    }

    const records = backupData.tables[table].data;
    if (records.length === 0) {
      results.imported[table] = 0;
      continue;
    }

    try {
      const { error } = await supabase
        .from(table)
        .upsert(records, { onConflict: "id" });

      if (error) {
        console.error(`Error importing ${table}:`, error);
        results.errors[table] = error.message;
        results.success = false;
      } else {
        results.imported[table] = records.length;
      }
    } catch (err) {
      console.error(`Exception importing ${table}:`, err);
      results.errors[table] = String(err);
      results.success = false;
    }
  }

  return results;
}
