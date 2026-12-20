import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashToken } from "@/lib/auth";

async function replyTelegram(chatId: number, text: string, replyMarkup?: unknown) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }),
  }).catch(() => {});
}

function buildRoleMenu(role: string) {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [
    [
      { text: "Dashboard", callback_data: "menu:dashboard" },
      { text: "My Leads", callback_data: "menu:leads" },
    ],
    [
      { text: "My Tasks", callback_data: "menu:tasks" },
      { text: "Follow-ups", callback_data: "menu:followups" },
    ],
  ];
  if (["super_admin", "admin", "sales_manager"].includes(role)) {
    rows.push([{ text: "Reports", callback_data: "menu:reports" }]);
  }
  rows.push([{ text: "Settings", callback_data: "menu:settings" }]);
  return { inline_keyboard: rows };
}

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Webhook secret not configured" }, { status: 503 });
  }
  const headerSecret = request.headers.get("x-telegram-bot-api-secret-token");
  if (headerSecret !== secret) {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  let update: {
    update_id?: number;
    message?: { chat?: { id: number }; from?: { id: number; username?: string }; text?: string };
    callback_query?: { id: string; from?: { id: number }; message?: { chat?: { id: number } }; data?: string };
  };
  try {
    update = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const sql = getSql();
  if (typeof update.update_id === "number") {
    const dedup = await sql`
      INSERT INTO telegram_processed_updates (update_id)
      VALUES (${update.update_id})
      ON CONFLICT (update_id) DO NOTHING
      RETURNING update_id
    `;
    if (dedup.length === 0) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
  }

  const msg = update.message;
  if (msg?.chat?.id && msg.from?.id && typeof msg.text === "string") {
    const chatId = msg.chat.id;
    const tgUserId = msg.from.id;
    const text = msg.text.trim();

    // Handle /start <token>
    if (text.startsWith("/start ")) {
      const rawToken = text.slice(7).trim();
      const tokenHash = hashToken(rawToken);
      const tokenRows = await sql`
        SELECT t.id AS token_id, t.user_id, u.name, u.role, u.is_active
        FROM telegram_linking_tokens t
        JOIN users u ON t.user_id = u.id
        WHERE t.token_hash = ${tokenHash}
          AND t.used_at IS NULL
          AND t.expires_at > NOW()
        LIMIT 1
      `;

      if (tokenRows.length === 0) {
        await replyTelegram(chatId, "Invalid or expired linking token. Please generate a new link from LeadDesk.");
        return NextResponse.json({ ok: true });
      }

      const row = tokenRows[0] as { token_id: string; user_id: string; name: string; role: string; is_active: boolean };
      if (!row.is_active) {
        await replyTelegram(chatId, "Your LeadDesk account is inactive. Contact an administrator.");
        return NextResponse.json({ ok: true });
      }

      await sql`UPDATE telegram_linking_tokens SET used_at = NOW() WHERE id = ${row.token_id}`;
      await sql`
        INSERT INTO telegram_account_links (user_id, telegram_user_id, telegram_username, status)
        VALUES (${row.user_id}, ${tgUserId}, ${msg.from.username ?? null}, 'active')
        ON CONFLICT (user_id) DO UPDATE SET
          telegram_user_id = EXCLUDED.telegram_user_id,
          telegram_username = EXCLUDED.telegram_username,
          status = 'active',
          linked_at = NOW()
      `;

      await replyTelegram(
        chatId,
        `Linked to LeadDesk as ${row.name} (${row.role}).`,
        buildRoleMenu(row.role)
      );
      return NextResponse.json({ ok: true });
    }

    // Resolve linked user for /start, /menu, /help, /settings
    const linked = await sql`
      SELECT u.name, u.role, u.is_active
      FROM telegram_account_links tal
      JOIN users u ON tal.user_id = u.id
      WHERE tal.telegram_user_id = ${tgUserId} AND tal.status = 'active'
      LIMIT 1
    `;

    if (linked.length === 0 || !(linked[0] as { is_active: boolean }).is_active) {
      await replyTelegram(
        chatId,
        "Your Telegram account is not linked to an active LeadDesk user. Sign in to LeadDesk and click 'Connect Telegram' in Settings."
      );
      return NextResponse.json({ ok: true });
    }

    const user = linked[0] as { name: string; role: string };
    const userRows = await sql`SELECT id FROM users WHERE id = (SELECT user_id FROM telegram_account_links WHERE telegram_user_id = ${tgUserId} LIMIT 1)`;
    const userId = String(userRows[0]?.id || "");
    const isSalesExec = user.role === "sales_executive";

    await sql`
      UPDATE telegram_account_links SET last_interaction_at = NOW()
      WHERE telegram_user_id = ${tgUserId}
    `;

    if (text === "/help") {
      await replyTelegram(
        chatId,
        "Commands: /dashboard, /enquiries, /my_leads, /customers, /deals, /tasks, /overdue, /followups, /search <query>, /menu"
      );
    } else if (text === "/dashboard") {
      const [lStats, cStats, dStats, tStats] = await Promise.all([
        sql`SELECT COUNT(*) FILTER (WHERE status = 'NEW')::int AS new_leads, COUNT(*)::int AS total_leads FROM leads WHERE archived = FALSE AND (${!isSalesExec} OR assigned_to = ${userId})`,
        sql`SELECT COUNT(*)::int AS total_customers FROM customers WHERE archived = FALSE AND (${!isSalesExec} OR assigned_to = ${userId})`,
        sql`SELECT COUNT(*) FILTER (WHERE status = 'open')::int AS open_deals, COUNT(*) FILTER (WHERE status = 'won')::int AS won_deals FROM deals WHERE archived = FALSE AND (${!isSalesExec} OR owner_id = ${userId})`,
        sql`SELECT COUNT(*) FILTER (WHERE status IN ('pending','in_progress'))::int AS pending_tasks, COUNT(*) FILTER (WHERE status IN ('pending','in_progress') AND due_at < NOW())::int AS overdue_tasks FROM tasks WHERE archived = FALSE AND (${!isSalesExec} OR assigned_to = ${userId})`,
      ]);
      await replyTelegram(
        chatId,
        [
          `LeadDesk Dashboard (${user.name})`,
          `New Enquiries: ${lStats[0].new_leads}`,
          `Active Leads: ${lStats[0].total_leads}`,
          `Customers: ${cStats[0].total_customers}`,
          `Open Deals: ${dStats[0].open_deals} | Won: ${dStats[0].won_deals}`,
          `Pending Tasks: ${tStats[0].pending_tasks} | Overdue: ${tStats[0].overdue_tasks}`,
        ].join("\n"),
        buildRoleMenu(user.role)
      );
    } else if (text === "/enquiries" || text === "/newleads" || text === "/my_leads") {
      const onlyNew = text === "/newleads";
      const onlyMine = text === "/my_leads" || isSalesExec;
      const rows = await sql`
        SELECT lead_number, customer_name, service, status, priority
        FROM leads
        WHERE archived = FALSE
          AND (${!onlyNew} OR status = 'NEW')
          AND (${!onlyMine} OR assigned_to = ${userId})
        ORDER BY created_at DESC LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.lead_number} | ${r.customer_name} | ${r.service} [${r.status}]`)
        : ["No leads found."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text === "/customers") {
      const rows = await sql`
        SELECT customer_number, customer_name, status FROM customers
        WHERE archived = FALSE AND (${!isSalesExec} OR assigned_to = ${userId})
        ORDER BY created_at DESC LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.customer_number} | ${r.customer_name} [${r.status}]`)
        : ["No customers found."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text === "/deals") {
      const rows = await sql`
        SELECT deal_number, title, amount, currency, status FROM deals
        WHERE archived = FALSE AND (${!isSalesExec} OR owner_id = ${userId})
        ORDER BY created_at DESC LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.deal_number} | ${r.title} (${r.currency} ${r.amount}) [${r.status}]`)
        : ["No deals found."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text === "/tasks" || text === "/mytasks" || text === "/overdue") {
      const overdueOnly = text === "/overdue";
      const rows = await sql`
        SELECT task_number, title, priority, status FROM tasks
        WHERE archived = FALSE
          AND (${!isSalesExec} OR assigned_to = ${userId})
          AND (${!overdueOnly} OR (due_at < NOW() AND status IN ('pending','in_progress')))
        ORDER BY due_at ASC NULLS LAST LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.task_number} | ${r.title} [${r.priority}/${r.status}]`)
        : ["No tasks found."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text === "/followups") {
      const rows = await sql`
        SELECT f.scheduled_at, l.lead_number, l.customer_name
        FROM follow_ups f JOIN leads l ON f.lead_id = l.id
        WHERE f.status = 'PENDING' AND (${!isSalesExec} OR f.assigned_to = ${userId})
        ORDER BY f.scheduled_at ASC LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.lead_number} (${r.customer_name}) — ${new Date(r.scheduled_at as string).toLocaleString()}`)
        : ["No pending follow-ups."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text.startsWith("/search ")) {
      const q = `%${text.slice(8).trim()}%`;
      const rows = await sql`
        SELECT lead_number, customer_name, service, status FROM leads
        WHERE archived = FALSE
          AND (${!isSalesExec} OR assigned_to = ${userId})
          AND (lead_number ILIKE ${q} OR customer_name ILIKE ${q} OR email ILIKE ${q} OR phone ILIKE ${q})
        ORDER BY created_at DESC LIMIT 5
      `;
      const lines = rows.length
        ? rows.map((r) => `• ${r.lead_number} | ${r.customer_name} | ${r.service} [${r.status}]`)
        : ["No matching records found."];
      await replyTelegram(chatId, lines.join("\n"));
    } else if (text.startsWith("/note ")) {
      const parts = text.slice(6).trim().split(/\s+/);
      const leadNumber = (parts[0] || "").toUpperCase();
      const noteText = parts.slice(1).join(" ").trim();
      if (!leadNumber || !noteText) {
        await replyTelegram(chatId, "Usage: /note LD-0001 Your internal note");
      } else {
        const lRows = await sql`
          SELECT id, assigned_to FROM leads WHERE lead_number = ${leadNumber} AND archived = FALSE LIMIT 1
        `;
        if (lRows.length === 0 || (isSalesExec && lRows[0].assigned_to !== userId)) {
          await replyTelegram(chatId, "Lead not found or access denied.");
        } else {
          await sql`
            INSERT INTO activities (lead_id, user_id, activity_type, description)
            VALUES (${lRows[0].id}, ${userId}, 'NOTE_ADDED', ${noteText.slice(0, 2000)})
          `;
          await replyTelegram(chatId, `Internal note added to ${leadNumber}.`);
        }
      }
    } else if (text.startsWith("/complete ")) {
      const taskNumber = text.slice(10).trim().toUpperCase();
      const updated = await sql`
        UPDATE tasks
        SET status = 'completed', completed_at = NOW(), completed_by = ${userId}, updated_at = NOW()
        WHERE task_number = ${taskNumber}
          AND status IN ('pending', 'in_progress')
          AND (${!isSalesExec} OR assigned_to = ${userId})
        RETURNING id
      `;
      if (updated.length === 0) {
        await replyTelegram(chatId, `Task ${taskNumber} not found, already closed, or access denied.`);
      } else {
        await sql`
          INSERT INTO task_activities (task_id, user_id, activity_type, description)
          VALUES (${updated[0].id}, ${userId}, 'TASK_COMPLETED', 'Completed via Telegram')
        `;
        await replyTelegram(chatId, `Task ${taskNumber} marked as completed.`);
      }
    } else {
      await replyTelegram(chatId, `LeadDesk Menu (${user.name}):`, buildRoleMenu(user.role));
    }
  }

  const cb = update.callback_query;
  if (cb?.id && cb.from?.id && cb.message?.chat?.id && cb.data) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: cb.id }),
      }).catch(() => {});
    }
    const linked = await sql`
      SELECT u.id, u.name, u.role, u.is_active
      FROM telegram_account_links tal
      JOIN users u ON tal.user_id = u.id
      WHERE tal.telegram_user_id = ${cb.from.id} AND tal.status = 'active'
      LIMIT 1
    `;
    if (linked.length > 0 && (linked[0] as { is_active: boolean }).is_active) {
      await replyTelegram(cb.message.chat.id, `Selected: ${cb.data.replace("menu:", "").toUpperCase()} — use /${cb.data.replace("menu:", "")} to view.`);
    }
  }

  return NextResponse.json({ ok: true });
}
