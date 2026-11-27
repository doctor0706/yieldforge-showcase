/* =========================================================================
   YieldForge™ Industrial Agent OS v4.2 — WeChat-Style Universal Client
   ========================================================================= */

let ENT_STATE = null;
let WX_LOGIN_ID = "manager";
let WX_NAV_TAB = "chats";
let WX_ACTIVE_SESSION = { type: "group", id: "wg_thailand_rescue" };
let WX_SELECTED_CONTACT = "a_router";
let WX_KANBAN_FILTER = "all";
let WX_SEARCH_KW = "";
let WX_DRAWER_MODE = null;
let WX_DRAWER_MEMBER_ID = "h_lin";
let WX_SHOT_SLOT = "primary";
let WX_TYPING_HINT = "";
let WX_SHOW_ROLE_MENU = false;
let WX_SHOW_AT_MENU = false;
let WX_SHOW_QUICK_MENU = false;
let WX_UNREAD = { wg_thailand_rescue: 2, wg_morocco_edge: 1, a_mixpilot: 1, a_plc_coder: 1 };

const LOGIN_IDENTITIES = [
  { id: "manager", name: "厂长/总工", role: "全局管理指挥席", dept_id: "all", avatarBg: "#07c160", short: "总管" },
  { id: "h_lin", name: "林总工", role: "研发首席架构师", dept_id: "dept_rd", avatarBg: "#2563eb", short: "林工" },
  { id: "h_zhou", name: "周车间主任", role: "前道/密炼主管", dept_id: "dept_mixing", avatarBg: "#d97706", short: "周主" },
  { id: "h_somchai", name: "Somchai 班组长", role: "泰国厂值班长", dept_id: "dept_mixing", avatarBg: "#ea580c", short: "Som" },
  { id: "h_wang", name: "王工艺师", role: "硫化/热工主管", dept_id: "dept_curing", avatarBg: "#dc2626", short: "王工" },
  { id: "h_chen", name: "陈质检经理", role: "LIMS质量签核官", dept_id: "dept_quality", avatarBg: "#7c3aed", short: "陈检" },
  { id: "h_zhao", name: "赵自动化工", role: "PLC与边缘主任", dept_id: "dept_equip", avatarBg: "#0891b2", short: "赵工" },
];

const AVATAR_PALETTE = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#dc2626", "#0891b2", "#4f46e5", "#0d9488"];

function wxHashColor(str) {
  let h = 0;
  for (let i = 0; i < (str || "").length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

function wxShortLabel(name, isAi) {
  if (!name) return "工";
  if (isAi) return name.split("-")[0].slice(0, 4);
  return name.replace(/\s+/g, "").slice(0, 2);
}

function wxGetCurrentIdentity() {
  const avail = LOGIN_IDENTITIES.filter((x) => x.id === "manager" || (ENT_STATE && ENT_STATE.members && ENT_STATE.members[x.id]));
  return avail.find((x) => x.id === WX_LOGIN_ID) || avail[0] || LOGIN_IDENTITIES[0];
}

function wxIsMessageMine(msg) {
  const me = wxGetCurrentIdentity();
  const s = msg.sender || msg.from || "";
  if (me.id === "manager") return s.includes("管理") || s.includes("厂长");
  if (msg.sender_id && msg.sender_id === me.id) return true;
  return s.includes(me.name);
}

function wxTotalUnread() {
  return Object.values(WX_UNREAD).reduce((a, b) => a + (b || 0), 0);
}

function wxRender9GridAvatar(memberIds) {
  const ids = (memberIds && memberIds.length ? memberIds : ["a_router", "h_lin", "a_mixpilot", "h_zhou", "a_cureopt", "h_wang", "a_plc_coder", "h_zhao", "a_vcal"]).slice(0, 9);
  return `<div class="wx-avatar-grid">${ids.map((id) => {
    const m = ENT_STATE.members && ENT_STATE.members[id];
    const isAi = id.startsWith("a_");
    const lbl = m ? wxShortLabel(m.name, isAi).slice(0, 1) : (isAi ? "AI" : "人");
    return `<span style="background:${isAi ? "#059669" : wxHashColor(id)};">${lbl}</span>`;
  }).join("")}</div>`;
}

function wxRenderSingleAvatar(idOrName, isAi, clickExpr) {
  const bg = isAi ? "#0f766e" : wxHashColor(idOrName);
  const lbl = wxShortLabel(idOrName, isAi);
  const clk = clickExpr ? `onclick="${clickExpr}" style="background:${bg};cursor:pointer;"` : `style="background:${bg};"`;
  return `<div class="wx-avatar-single" ${clk}>${lbl}${isAi ? `<span class="wx-ai-corner">AI</span>` : ""}</div>`;
}


async function renderEnterpriseOsTab() {
  const pane = document.getElementById("tab-enterprise-os");
  if (!pane) return;
  if (!ENT_STATE) {
    const res = await fetch("/api/enterprise/state");
    ENT_STATE = await res.json();
  }
  const wgs = ENT_STATE.workgroups || [];
  if (WX_ACTIVE_SESSION.type === "group" && !wgs.find((g) => g.group_id === WX_ACTIVE_SESSION.id)) {
    WX_ACTIVE_SESSION = { type: "group", id: (wgs[0] && wgs[0].group_id) || "wg_thailand_rescue" };
  }
  if (WX_ACTIVE_SESSION.type === "member" && !ENT_STATE.members[WX_ACTIVE_SESSION.id]) {
    WX_ACTIVE_SESSION = { type: "group", id: (wgs[0] && wgs[0].group_id) || "wg_thailand_rescue" };
  }

  const me = wxGetCurrentIdentity();
  const activeTenant = ENT_STATE.active_tenant || (ENT_STATE.tenant_catalog && ENT_STATE.tenant_catalog[0]) || {};
  const unreadSum = wxTotalUnread();
  const pendingCnt = wgs.reduce((acc, g) => acc + (g.tasks || []).filter((t) => t.status === "pending_approval").length, 0);

  pane.innerHTML = `
    <div class="wx-shell-wrap" onclick="wxCloseFloatingMenus(event)">
      <div class="wx-os-chrome">
        <div class="wx-chrome-left">
          <div class="wx-mac-dots">
            <span style="background:#ff5f56;"></span><span style="background:#ffbd2e;"></span><span style="background:#27c93f;"></span>
          </div>
          <span class="wx-os-badge">YieldForge™ 工枢 OS v4.2</span>
          <div class="wx-tenant-bar">
            ${(ENT_STATE.tenant_catalog || []).map((t) => `
              <button class="wx-tenant-pill ${t.tenant_id === ENT_STATE.active_tenant_id ? "active" : ""}" onclick="wxSwitchTenant('${t.tenant_id}')" title="${t.industry_pack}">
                🏢 ${t.short_name} <span style="opacity:0.75;font-size:10px;">[${t.industry_tag.split("·")[0].trim()}]</span>
              </button>`).join("")}
            <button class="wx-tenant-pill add-btn" onclick="wxOpenNewTenantModal()">+ 72h接入新工厂</button>
          </div>
        </div>
        <div class="wx-chrome-right">
          <span><i class="wx-live-dot"></i>${activeTenant.compute_cluster || "8×RTX A6000 在线"}</span>
          <span style="opacity:0.4;">|</span>
          <span>⚡ ${activeTenant.edge_status || "PLC 10ms 看门狗正常"}</span>
          <span style="opacity:0.4;">|</span>
          <span style="color:#5ef09c;font-weight:600;">VAULT-LM Gen.${ENT_STATE.org_summary.evolution_generation}</span>
        </div>
      </div>

      <div class="wx-main-body">
        <aside class="wx-dock">
          <div class="wx-dock-top">
            <div class="wx-my-avatar-btn" style="background:${me.avatarBg};" onclick="wxToggleRoleMenu(event)" title="点击切换当前登录员工/管理视角">
              ${me.short}<span class="wx-online-badge"></span>
            </div>
            <div style="font-size:9.5px;color:#b8b8b8;text-align:center;margin-top:-6px;margin-bottom:4px;">${me.name}</div>
            <button class="wx-dock-btn ${WX_NAV_TAB === "chats" ? "active" : ""}" onclick="wxSwitchNav('chats')">
              <span class="wx-dock-icon">💬</span><span class="wx-dock-lbl">消息</span>
              ${unreadSum > 0 ? `<span class="wx-unread-badge">${unreadSum}</span>` : ""}
            </button>
            <button class="wx-dock-btn ${WX_NAV_TAB === "contacts" ? "active" : ""}" onclick="wxSwitchNav('contacts')">
              <span class="wx-dock-icon">👥</span><span class="wx-dock-lbl">通讯录</span>
            </button>
            <button class="wx-dock-btn ${WX_NAV_TAB === "kanban" ? "active" : ""}" onclick="wxSwitchNav('kanban')">
              <span class="wx-dock-icon">📋</span><span class="wx-dock-lbl">工单签核</span>
              ${pendingCnt > 0 ? `<span class="wx-unread-badge" style="background:#f59e0b;">${pendingCnt}</span>` : ""}
            </button>
            <button class="wx-dock-btn ${WX_NAV_TAB === "packs" ? "active" : ""}" onclick="wxSwitchNav('packs')">
              <span class="wx-dock-icon">🧩</span><span class="wx-dock-lbl">通用外放</span>
            </button>
          </div>
          <div class="wx-dock-bottom">
            <button class="wx-dock-btn" onclick="wxOpenDrawer('plc')" title="多品牌PLC自动编程台"><span class="wx-dock-icon">⚡</span><span class="wx-dock-lbl">PLC编程</span></button>
            ${window.IS_STANDALONE_PRODUCT
              ? `<a class="wx-dock-btn" href="/index.html" style="text-decoration:none;" title="底层实测基准与3D沙盘"><span class="wx-dock-icon">📊</span><span class="wx-dock-lbl">基准沙盘</span></a>`
              : `<button class="wx-dock-btn" onclick="switchTab('tab-rsi-mps')" title="3D(.step)沙盘"><span class="wx-dock-icon">📊</span><span class="wx-dock-lbl">3D沙盘</span></button>`}
          </div>
        </aside>

        ${WX_SHOW_ROLE_MENU ? wxRenderRoleSwitcherPopover(me) : ""}
        ${WX_NAV_TAB === "chats" ? wxRenderChatsView(me, activeTenant) : ""}
        ${WX_NAV_TAB === "contacts" ? wxRenderContactsView() : ""}
        ${WX_NAV_TAB === "kanban" ? wxRenderKanbanView(me) : ""}
        ${WX_NAV_TAB === "packs" ? wxRenderDomainPacksView(activeTenant) : ""}
        ${WX_DRAWER_MODE && typeof wxRenderEngineeringDrawer === "function" ? wxRenderEngineeringDrawer() : ""}
      </div>
    </div>
    <div id="wx-modal-portal"></div>
  `;

  const streamEl = document.getElementById("wx-msg-stream");
  if (streamEl) streamEl.scrollTop = streamEl.scrollHeight;
  if (WX_DRAWER_MODE && typeof wxHydrateDrawerData === "function") wxHydrateDrawerData();
}
function wxRenderRoleSwitcherPopover(me) {
  const avail = LOGIN_IDENTITIES.filter((x) => x.id === "manager" || (ENT_STATE.members && ENT_STATE.members[x.id]));
  return `
    <div onclick="event.stopPropagation()" style="position:absolute;left:70px;top:12px;width:272px;background:#fff;border:1px solid #dcdfe6;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,0.22);z-index:80;padding:10px;">
      <div style="font-size:11.5px;font-weight:700;color:#555;padding-bottom:6px;border-bottom:1px solid #f0f0f0;margin-bottom:6px;">
        👤 切换登录身份 (本人消息自动呈右侧绿气泡)
      </div>
      ${avail.map((r) => `
        <div onclick="wxSelectLoginIdentity('${r.id}')" style="display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:6px;cursor:pointer;background:${r.id === me.id ? "#e8f8ee" : "transparent"};">
          <div style="width:28px;height:28px;border-radius:5px;background:${r.avatarBg};color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;">${r.short}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:12.5px;font-weight:600;color:#111;">${r.name}</div>
            <div style="font-size:10.5px;color:#777;">${r.role}</div>
          </div>
          ${r.id === me.id ? `<span style="color:#07c160;font-weight:700;">✓</span>` : ""}
        </div>`).join("")}
    </div>
  `;
}

function wxRenderChatsView(me, activeTenant) {
  const kw = (WX_SEARCH_KW || "").trim().toLowerCase();
  const wgs = (ENT_STATE.workgroups || []).filter((g) => {
    const matchKw = !kw || g.name.toLowerCase().includes(kw) || (g.departments || []).join("").toLowerCase().includes(kw);
    if (!matchKw) return false;
    if (me.id === "manager") return true;
    return !g.member_ids || g.member_ids.includes(me.id) || g.pinned;
  });

  const allMembers = Object.values(ENT_STATE.members || {}).filter((m) => {
    if (m.id === me.id) return false;
    const matchKw = !kw || m.name.toLowerCase().includes(kw) || m.dept_name.toLowerCase().includes(kw) || m.role.toLowerCase().includes(kw);
    if (!matchKw) return false;
    if (me.id === "manager") return true;
    return m.dept_id === me.dept_id || m.kind === "ai";
  });

  return `
    <section class="wx-mid-col">
      <div class="wx-search-bar">
        <input class="wx-search-input" placeholder="🔍 搜索群聊、AI数字员工、工单..." value="${WX_SEARCH_KW}" oninput="WX_SEARCH_KW=this.value;renderEnterpriseOsTab();" />
        <button class="wx-plus-btn" onclick="wxOpenCreateGroupModal()" title="发起新跨部门人机工作群">+</button>
      </div>
      <div class="wx-session-list">
        <div class="wx-sec-header">📌 置顶跨部门协同工作群 (${wgs.length})</div>
        ${wgs.map((g) => {
          const lastMsg = (g.messages && g.messages[g.messages.length - 1]) || { text: "暂无消息", time: "" };
          const isAct = WX_ACTIVE_SESSION.type === "group" && WX_ACTIVE_SESSION.id === g.group_id;
          const unread = WX_UNREAD[g.group_id] || 0;
          return `
            <div class="wx-session-item pinned ${isAct ? "active" : ""}" onclick="wxOpenSession('group','${g.group_id}')">
              <div style="position:relative;">
                ${wxRender9GridAvatar(g.member_ids)}
                ${unread > 0 ? `<span class="wx-unread-badge" style="top:-4px;right:-4px;">${unread}</span>` : ""}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:13px;font-weight:600;color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${g.name}</span>
                  <span style="font-size:10.5px;color:#8c8c8c;margin-left:4px;">${(lastMsg.time || "").slice(0, 5)}</span>
                </div>
                <div style="font-size:11.5px;color:#6b6b6b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
                  ${lastMsg.sender && lastMsg.sender !== "系统通知" ? `${lastMsg.sender}: ` : ""}${lastMsg.text}
                </div>
              </div>
            </div>`;
        }).join("")}

        <div class="wx-sec-header">🤖 专职工业 AI 数字员工与岗位直连 (${allMembers.length})</div>
        ${allMembers.map((m) => {
          const lastM = (m.messages && m.messages[m.messages.length - 1]) || { text: m.current_work, time: "在线" };
          const isAct = WX_ACTIVE_SESSION.type === "member" && WX_ACTIVE_SESSION.id === m.id;
          const unread = WX_UNREAD[m.id] || 0;
          return `
            <div class="wx-session-item ${isAct ? "active" : ""}" onclick="wxOpenSession('member','${m.id}')">
              <div style="position:relative;">
                ${wxRenderSingleAvatar(m.name, m.kind === "ai")}
                ${unread > 0 ? `<span class="wx-unread-badge" style="top:-4px;right:-4px;">${unread}</span>` : ""}
              </div>
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:13px;font-weight:600;color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.name}</span>
                  <span style="font-size:10px;color:#888;">${(lastM.time || "").slice(0, 5)}</span>
                </div>
                <div style="font-size:11px;color:#737373;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">[${m.dept_name.slice(0, 4)}] ${lastM.text}</div>
              </div>
            </div>`;
        }).join("")}
      </div>
    </section>
    ${wxRenderRightChatPane(me, activeTenant)}
  `;
}

function wxRenderRightChatPane(me, activeTenant) {
  let title = "", sub = "", messages = [], groupObj = null, memberObj = null;
  if (WX_ACTIVE_SESSION.type === "group") {
    groupObj = (ENT_STATE.workgroups || []).find((g) => g.group_id === WX_ACTIVE_SESSION.id) || ENT_STATE.workgroups[0];
    title = `${groupObj.name} (${(groupObj.member_ids || []).length || 8})`;
    sub = `${(groupObj.departments || []).join(" · ")} | ${activeTenant.compute_cluster || "8×A6000 在线"}`;
    messages = groupObj.messages || [];
  } else {
    memberObj = ENT_STATE.members[WX_ACTIVE_SESSION.id] || Object.values(ENT_STATE.members)[0];
    title = `${memberObj.name} ${memberObj.kind === "ai" ? "🤖 [专职工业AI数字员工]" : "👤 [真人岗位专家]"}`;
    sub = `${memberObj.dept_name} · ${memberObj.role}`;
    messages = (memberObj.messages || []).map((m) => ({
      time: m.time, sender: m.from, sender_id: m.is_ai && memberObj.kind === "ai" ? memberObj.id : "",
      sender_type: m.is_ai ? "ai" : "human", dept: memberObj.dept_name, text: m.text, msg_type: m.msg_type || "text", card: m.card,
    }));
  }

  return `
    <section class="wx-chat-col">
      <header class="wx-chat-header">
        <div style="min-width:0;">
          <div class="wx-chat-title">${title}</div>
          <div style="font-size:11px;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sub}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <button class="wx-tool-btn" onclick="wxOpenDrawer('sim','${memberObj ? memberObj.id : "h_lin"}')">🖥 仿真桌面</button>
          <button class="wx-tool-btn" onclick="wxOpenDrawer('plc')">⚡ PLC调试</button>
          <button class="wx-tool-btn" onclick="wxOpenDrawer('group_info')" style="font-weight:700;padding:3px 10px;">···</button>
        </div>
      </header>

      <div class="wx-msg-stream" id="wx-msg-stream">
        ${memberObj ? wxRenderMemberPinnedSimCard(memberObj) : ""}
        ${messages.map((msg) => wxRenderMessageRow(msg, groupObj)).join("")}
        ${WX_TYPING_HINT ? `<div class="wx-sys-pill" style="background:#e8f8ee;color:#067d3e;border:1px solid #b7eb8f;">${WX_TYPING_HINT}</div>` : ""}
      </div>

      ${wxRenderBottomInputBox(me, groupObj, memberObj)}
    </section>
  `;
}

function wxRenderMemberPinnedSimCard(m) {
  const s = m.sim_software;
  return `
    <div class="wx-sys-pill" style="background:#eef2ff;color:#3730a3;">
      已直连 ${m.name} 实时工位 · 正在运行：${s.software_name}
    </div>
    <div class="wx-msg-row">
      ${wxRenderSingleAvatar(m.name, m.kind === "ai", `wxShowMemberCardModal('${m.id}')`)}
      <div>
        <div style="font-size:11px;color:#777;margin-bottom:3px;">${m.name} · ${m.dept_name}</div>
        ${wxRenderRichCardHtml({
          card_type: "cae", software: s.software_name, cmd: s.exec_cmd,
          primary_shot: s.primary_shot, secondary_shot: s.secondary_shot,
          caption: s.primary_caption, readouts: s.key_readouts,
        })}
      </div>
    </div>
  `;
}

function wxRenderMessageRow(msg, groupObj) {
  if (msg.msg_type === "system" || msg.sender_type === "system") {
    return `<div class="wx-sys-pill">${msg.text}</div>`;
  }
  const mine = wxIsMessageMine(msg);
  const isAi = msg.sender_type === "ai";
  const senderId = msg.sender_id || Object.keys(ENT_STATE.members || {}).find((k) => ENT_STATE.members[k].name === msg.sender) || "";
  const avatarClick = senderId ? `wxShowMemberCardModal('${senderId}')` : "";
  return `
    <div class="wx-msg-row ${mine ? "mine" : ""}">
      ${wxRenderSingleAvatar(msg.sender, isAi, avatarClick)}
      <div style="display:flex;flex-direction:column;align-items:${mine ? "flex-end" : "flex-start"};max-width:calc(100% - 54px);">
        <div style="font-size:11px;color:#7c7c7c;margin-bottom:3px;display:flex;align-items:center;gap:5px;">
          <span>${msg.sender}</span>
          ${msg.dept ? `<span style="opacity:0.8;">· ${msg.dept}</span>` : ""}
          ${isAi ? `<span style="background:#e6f4ff;color:#1677ff;font-size:10px;padding:0 5px;border-radius:3px;font-weight:600;">🤖 AI数字员工</span>` : ""}
          <span style="opacity:0.65;">${msg.time || ""}</span>
        </div>
        ${msg.text ? `<div class="wx-bubble">${msg.text}</div>` : ""}
        ${msg.card ? wxRenderRichCardHtml(msg.card, groupObj) : ""}
      </div>
    </div>
  `;
}

function wxRenderRichCardHtml(c, groupObj) {
  const ct = c.card_type || "cae";
  if (ct === "cae") {
    const capSafe = (c.caption || "").replace(/'/g, "");
    const swSafe = (c.software || "").replace(/'/g, "");
    return `
      <div class="wx-rich-card">
        <div class="wx-card-head" style="background:#eff6ff;color:#1d4ed8;">
          <span>🖥 A6000 原生仿真图卡 · ${(c.software || "").slice(0, 30)}</span>
          <span style="font-size:10px;">CAE小程序</span>
        </div>
        <div class="wx-card-body">
          <div onclick="wxOpenImageViewer('${c.primary_shot}','${c.secondary_shot || ""}','${capSafe}','${swSafe}')" style="background:#0d1117;border-radius:6px;padding:6px;cursor:zoom-in;position:relative;">
            <img src="${c.primary_shot}" onload="const s=document.getElementById('wx-msg-stream');if(s)s.scrollTop=s.scrollHeight;" style="width:100%;max-height:175px;object-fit:contain;display:block;border-radius:4px;" />
            <span style="position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,0.72);color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;">🔍 点击缩放看图</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;">
            ${(c.readouts || []).map((r) => `<span class="tag-good">${r}</span>`).join("")}
          </div>
          ${c.cmd ? `<div style="font-family:monospace;font-size:10.5px;color:#64748b;margin-top:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">$ ${c.cmd}</div>` : ""}
        </div>
        <div class="wx-card-foot" onclick="wxOpenImageViewer('${c.primary_shot}','${c.secondary_shot || ""}','${capSafe}','${swSafe}')">
          <span>打开微信看图器 / 切换主副窗口</span><span>➔</span>
        </div>
      </div>`;
  }
  if (ct === "approval") {
    const gid = (groupObj && groupObj.group_id) || WX_ACTIVE_SESSION.id;
    const matchedTask = groupObj && (groupObj.tasks || []).find((t) => t.task_id === c.task_id);
    const isDone = c.approved || (matchedTask && matchedTask.status === "completed");
    return `
      <div class="wx-rich-card" style="border-color:${isDone ? "#86efac" : "#fcd34d"};">
        <div class="wx-card-head" style="background:${isDone ? "#dcfce7" : "#fef3c7"};color:${isDone ? "#166534" : "#92400e"};">
          <span>📑 企微产线签核单 · ${c.task_id}</span>
          <span>${isDone ? "✓ 已签核生效" : "⏳ 待真人签核"}</span>
        </div>
        <div class="wx-card-body" style="font-size:12px;">
          <div style="font-weight:700;font-size:13px;color:#111;margin-bottom:4px;">${c.title}</div>
          <div style="color:#555;margin-bottom:5px;">责任部门：${c.dept} · 协同：${c.owner || ""}</div>
          <div style="margin-bottom:6px;"><span class="tag-good">🛡 ${c.vcal_badge || "V-CAL 零倒退 100% 通过"}</span></div>
          <div style="color:#374151;font-size:11.5px;margin-bottom:8px;">预期收益：<strong>${c.impact || ""}</strong></div>
          ${isDone
            ? `<div style="background:#f0fdf4;color:#15803d;padding:6px 10px;border-radius:5px;font-weight:600;text-align:center;">✅ 已批准并刷入边缘 PLC (${c.approved_by || "真人主任签核"})</div>`
            : `<button class="wx-send-btn" style="width:100%;padding:7px 12px;" onclick="wxApproveTaskInChat('${gid}','${c.task_id}')">✅ 批准并刷写产线 PLC (沉淀 VAULT-LM 经验)</button>`}
        </div>
      </div>`;
  }
  const drawerTarget = ct === "plc" ? "plc" : (ct === "rl" ? "rl" : "edge");
  const headBg = ct === "plc" ? "#f3e8ff" : (ct === "rl" ? "#ecfdf5" : "#fff7ed");
  const headColor = ct === "plc" ? "#6b21a8" : (ct === "rl" ? "#065f46" : "#9a3412");
  return `
    <div class="wx-rich-card">
      <div class="wx-card-head" style="background:${headBg};color:${headColor};">
        <span>⚡ ${c.title || "工业控制小程序卡片"}</span>
        <span>${ct.toUpperCase()}</span>
      </div>
      <div class="wx-card-body" style="font-size:12px;color:#374151;">
        ${c.bits ? `<div>位宽：<strong>${c.bits}</strong> · 内存：<strong>${c.sram_fit}</strong> · 延迟：<strong>${c.latency}</strong><br/>标定：${c.few_shot}<br/>产物：<code>${c.artifact}</code></div>` : ""}
        ${c.kpi ? `<div>提效：<strong>${c.speedup}</strong> · 最优指标：<strong>${c.kpi}</strong><br/><span style="color:#6b7280;font-size:11px;">${c.space || ""}</span></div>` : ""}
        ${c.snippet ? `<div style="margin-bottom:4px;">签名：<code>${c.signature}</code> · <strong>${c.quality}</strong></div><pre style="background:#0f172a;color:#e2e8f0;padding:6px 8px;border-radius:5px;font-size:10.5px;overflow-x:auto;">${c.snippet}</pre>` : ""}
      </div>
      <div class="wx-card-foot" onclick="wxOpenDrawer('${drawerTarget}')">
        <span>在右侧工程工作台打开实时调参运行</span><span>➔</span>
      </div>
    </div>`;
  }

function wxRenderBottomInputBox(me, groupObj, memberObj) {
  const aiAgents = Object.values(ENT_STATE.members || {}).filter((m) => m.kind === "ai");
  const quickPrompts = [
    "@CureOpt-PINN-Agent 请对硫化开模时间做24层PINN寻优并生成PLC代码",
    "@TireMind-RD-Agent 评估高湿工况下白炭黑配方滚阻与二段硅烷化转速",
    "@EdgeDeploy-Quant-Agent 编译Hessian混合精度边缘包并校核512KB片上SRAM",
  ];
  return `
    <div class="wx-input-box">
      ${WX_SHOW_AT_MENU ? `
        <div onclick="event.stopPropagation()" style="position:absolute;left:14px;bottom:164px;background:#fff;border:1px solid #d1d5db;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.16);padding:6px;width:250px;z-index:50;">
          <div style="font-size:11px;color:#888;padding:3px 6px;">选择要 @ 调度的专职 AI 数字员工</div>
          ${aiAgents.map((a) => `<div onclick="wxInsertAtAgent('${a.name}')" style="padding:5px 8px;font-size:12px;cursor:pointer;border-radius:4px;" onmouseover="this.style.background='#e8f8ee'" onmouseout="this.style.background='transparent'">🤖 <strong>@${a.name}</strong> <span style="color:#888;font-size:10.5px;">${a.dept_name.slice(0, 4)}</span></div>`).join("")}
        </div>` : ""}
      ${WX_SHOW_QUICK_MENU ? `
        <div onclick="event.stopPropagation()" style="position:absolute;left:14px;bottom:164px;background:#fff;border:1px solid #d1d5db;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.16);padding:6px;width:410px;max-width:90vw;z-index:50;">
          <div style="font-size:11px;color:#888;padding:3px 6px;">一键填入典型工业协同指令</div>
          ${quickPrompts.map((p) => `<div onclick="wxUseQuickPrompt('${p}')" style="padding:6px 8px;font-size:12px;cursor:pointer;border-radius:4px;" onmouseover="this.style.background='#e8f8ee'" onmouseout="this.style.background='transparent'">💬 ${p}</div>`).join("")}
        </div>` : ""}

      <div class="wx-toolbar">
        <button class="wx-tool-btn" onclick="event.stopPropagation();WX_SHOW_QUICK_MENU=!WX_SHOW_QUICK_MENU;WX_SHOW_AT_MENU=false;renderEnterpriseOsTab();">😊 快捷话术</button>
        <button class="wx-tool-btn" onclick="event.stopPropagation();WX_SHOW_AT_MENU=!WX_SHOW_AT_MENU;WX_SHOW_QUICK_MENU=false;renderEnterpriseOsTab();">@ 提及AI员工</button>
        <button class="wx-tool-btn" onclick="wxPushCardToCurrentChat('cae')">🖼 发送仿真图卡</button>
        <button class="wx-tool-btn" onclick="wxPushCardToCurrentChat('plc')">⚡ 插入PLC编程卡</button>
        <button class="wx-tool-btn" onclick="wxPushCardToCurrentChat('rl')">🎯 发起RL寻优卡</button>
        <button class="wx-tool-btn" onclick="wxPushCardToCurrentChat('edge')">📦 推送边缘量化包</button>
      </div>
      <textarea id="wx-chat-input" class="wx-textarea" placeholder="以【${me.name}】身份发送指令（可 @AI数字员工 触发 A6000 仿真与 PLC 自动编程，Enter 发送 / Shift+Enter 换行）..." onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();wxSendChatMessage();}"></textarea>
      <div class="wx-send-bar">
        <span style="font-size:11px;color:#8c8c8c;">当前登录：<strong style="color:#07c160;">${me.name} (${me.role})</strong> · 消息自动加密审计</span>
        <button class="wx-send-btn" onclick="wxSendChatMessage()">发送(S)</button>
      </div>
    </div>`;
}

/* ================= 2. 通讯录 (WeChat Contacts & AI Organization) ================= */
function wxRenderContactsView() {
  const members = ENT_STATE.members || {};
  const aiList = Object.values(members).filter((m) => m.kind === "ai");
  const cur = members[WX_SELECTED_CONTACT] || aiList[0] || Object.values(members)[0];
  const sim = cur.sim_software;
  const deptObj = (ENT_STATE.departments || []).find((d) => d.dept_id === cur.dept_id) || {};

  return `
    <section class="wx-mid-col">
      <div class="wx-search-bar">
        <span style="font-size:13px;font-weight:700;color:#222;padding-left:4px;">👥 企业人机组织通讯录 (${Object.keys(members).length})</span>
      </div>
      <div class="wx-session-list">
        <div class="wx-sec-header">🤖 专职工业 AI 数字员工总队 (${aiList.length})</div>
        ${aiList.map((a) => `
          <div class="wx-session-item ${cur.id === a.id ? "active" : ""}" onclick="WX_SELECTED_CONTACT='${a.id}';renderEnterpriseOsTab();">
            ${wxRenderSingleAvatar(a.name, true)}
            <div style="min-width:0;flex:1;">
              <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${a.name}</div>
              <div style="font-size:11px;color:#777;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${a.dept_name}</div>
            </div>
          </div>`).join("")}

        ${(ENT_STATE.departments || []).map((d) => `
          <div class="wx-sec-header">🏢 ${d.name}</div>
          ${(d.human_members || []).map((hm) => `
            <div class="wx-session-item ${cur.id === hm.id ? "active" : ""}" onclick="WX_SELECTED_CONTACT='${hm.id}';renderEnterpriseOsTab();">
              ${wxRenderSingleAvatar(hm.name, false)}
              <div style="min-width:0;flex:1;">
                <div style="font-size:12.5px;font-weight:600;">${hm.name}</div>
                <div style="font-size:11px;color:#777;">${hm.role}</div>
              </div>
            </div>`).join("")}
        `).join("")}
      </div>
    </section>

    <section class="wx-chat-col" style="align-items:center;justify-content:center;padding:24px;overflow-y:auto;">
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;width:min(620px,95%);padding:28px;box-shadow:0 8px 28px rgba(0,0,0,0.06);">
        <div style="display:flex;gap:18px;align-items:center;padding-bottom:18px;border-bottom:1px solid #f0f0f0;">
          <div style="transform:scale(1.25);transform-origin:left center;margin-right:10px;">${wxRenderSingleAvatar(cur.name, cur.kind === "ai")}</div>
          <div style="flex:1;">
            <div style="font-size:20px;font-weight:700;display:flex;align-items:center;gap:8px;">
              <span>${cur.name}</span>
              <span class="tag-good">${cur.kind === "ai" ? "🤖 专职AI数字员工" : "👤 真人岗位专家"}</span>
            </div>
            <div style="font-size:13px;color:#666;margin-top:4px;">所属部门：${cur.dept_name} · 岗位/底座：${cur.role}</div>
            <div style="font-size:12px;color:#059669;margin-top:3px;">负责产线范围：${deptObj.plant_scope || "全厂协同"} | 部门KPI：${deptObj.kpi_target || ""}</div>
          </div>
        </div>
        <div style="padding:16px 0;font-size:13px;color:#333;">
          <div style="margin-bottom:10px;"><strong>当前实时工作流：</strong>${cur.current_work}</div>
          <div style="font-size:12px;color:#666;margin-bottom:6px;">正在运行的实时仿真/控制桌面 (<code>${sim.server_node}</code>)：</div>
          <div onclick="wxOpenImageViewer('${sim.primary_shot}','${sim.secondary_shot}','${(sim.primary_caption || "").replace(/'/g, "")}','${(sim.software_name || "").replace(/'/g, "")}')" style="background:#0d1117;border-radius:8px;padding:8px;cursor:zoom-in;">
            <img src="${sim.primary_shot}" style="width:100%;max-height:220px;object-fit:contain;display:block;border-radius:4px;" />
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
            ${(sim.key_readouts || []).map((r) => `<span class="tag-good">${r}</span>`).join("")}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding-top:10px;">
          <button class="wx-send-btn" style="padding:10px;font-size:14px;" onclick="wxOpenSession('member','${cur.id}')">💬 发消息 (一对一直连)</button>
          <button class="wx-tool-btn" style="padding:10px;font-size:13.5px;font-weight:700;" onclick="wxOpenDrawer('sim','${cur.id}')">🖥 查看实时仿真与PLC工作台</button>
        </div>
      </div>
    </section>
  `;
}

/* ================= 3. 部门任务与签核泳道看板 (Tasks & HITL Kanban) ================= */
function wxRenderKanbanView(me) {
  const allTasks = [];
  (ENT_STATE.workgroups || []).forEach((g) => {
    (g.tasks || []).forEach((t) => allTasks.push({ ...t, group_id: g.group_id, group_name: g.name }));
  });
  const filtered = allTasks.filter((t) => WX_KANBAN_FILTER === "all" || t.status === WX_KANBAN_FILTER);

  return `
    <section class="wx-chat-col" style="padding:18px 22px;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <div style="font-size:17px;font-weight:700;">📋 五大职能部门 DAG 协同工单与 HITL 人工签核看板</div>
          <div style="font-size:12px;color:#666;">所有涉及改写产线 PLC 寄存器或边缘模型权重的工单均强制经过 V-CAL 零倒退校验与真人工程师一键签核</div>
        </div>
        <div style="display:flex;gap:6px;">
          ${[
            { k: "all", l: `全部工单 (${allTasks.length})` },
            { k: "pending_approval", l: "⏳ 待真人签核" },
            { k: "completed", l: "✓ 已闭环归档" },
          ].map((f) => `<button class="wx-tool-btn" style="${WX_KANBAN_FILTER === f.k ? "background:#07c160;color:#fff;border-color:#07c160;font-weight:600;" : ""}" onclick="WX_KANBAN_FILTER='${f.k}';renderEnterpriseOsTab();">${f.l}</button>`).join("")}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:12px;align-items:start;">
        ${(ENT_STATE.departments || []).map((d) => {
          const dTasks = filtered.filter((t) => t.dept === d.name);
          return `
            <div style="background:#ebedf0;border-radius:8px;padding:10px;border:1px solid #dcdfe6;">
              <div style="font-weight:700;font-size:13px;color:#111;margin-bottom:2px;">${d.name} (${dTasks.length})</div>
              <div style="font-size:10.5px;color:#666;margin-bottom:8px;">${d.kpi_target}</div>
              ${dTasks.length === 0 ? `<div style="font-size:11.5px;color:#999;padding:14px 6px;text-align:center;">当前筛选下暂无工单</div>` : ""}
              ${dTasks.map((t) => `
                <div style="background:#fff;border-radius:7px;padding:10px;margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,0.06);border-left:3px solid ${t.status === "completed" ? "#07c160" : "#f59e0b"};">
                  <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;margin-bottom:4px;">
                    <span>${t.task_id}</span>
                    <span class="${t.status === "completed" ? "tag-good" : "tag-warn"}">${t.status === "completed" ? "已签核" : "待签核"}</span>
                  </div>
                  <div style="font-size:12.5px;font-weight:600;color:#111;margin-bottom:4px;">${t.title}</div>
                  <div style="font-size:11px;color:#666;margin-bottom:6px;">执行：${t.owner}<br/>指标：<strong>${t.metric}</strong></div>
                  <div style="display:flex;gap:6px;">
                    <button class="wx-tool-btn" style="flex:1;" onclick="wxOpenSession('group','${t.group_id}')">进入群聊</button>
                    ${t.status === "pending_approval" ? `<button class="wx-send-btn" style="padding:3px 8px;font-size:11px;" onclick="wxApproveTaskInChat('${t.group_id}','${t.task_id}')">✅ 签核</button>` : ""}
                  </div>
                </div>`).join("")}
            </div>`;
        }).join("")}
      </div>
    </section>
  `;
}

/* ================= 4. 通用行业包与商业外放配置中心 (Universal Product Studio) ================= */
function wxRenderDomainPacksView(activeTenant) {
  const catalog = ENT_STATE.tenant_catalog || [];
  return `
    <section class="wx-chat-col" style="padding:20px 26px;overflow-y:auto;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;border-radius:10px;padding:18px 22px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <div style="font-size:18px;font-weight:700;">🧩 YieldForge™ 工枢 ·「1个通用自进化内核 + N个可插拔行业包」商业外放中心</div>
          <div style="font-size:12.5px;color:#cbd5e1;margin-top:4px;">不止服务单一轮胎工厂：同一套微信协同外壳、VAULT-LM 零倒退进化、多品牌 IEC 61131-3 自动编程与 3.65-Bit 边缘底座，72h 开箱赋能流程与离散制造业</div>
        </div>
        <button class="wx-send-btn" style="padding:9px 18px;font-size:13px;" onclick="wxOpenNewTenantModal()">🚀 + 72h 接入外部新客户工厂</button>
      </div>

      <div style="font-size:14px;font-weight:700;margin-bottom:10px;">已挂载的企业空间与行业机理包 (点击一键热切换整套 AI 组织、仿真与 PLC 方言)</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-bottom:18px;">
        ${catalog.map((t) => {
          const isCur = t.tenant_id === ENT_STATE.active_tenant_id;
          return `
            <div style="background:#fff;border:2px solid ${isCur ? "#07c160" : "#e5e7eb"};border-radius:10px;padding:15px;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <span style="font-weight:700;font-size:14.5px;color:#111;">${t.brand_name}</span>
                ${isCur ? `<span class="tag-good">当前运行中</span>` : `<span style="font-size:11px;color:#666;">可热切换</span>`}
              </div>
              <div style="font-size:12px;color:#059669;font-weight:600;margin-bottom:6px;">📦 ${t.industry_pack}</div>
              <div style="font-size:12px;color:#555;line-height:1.6;margin-bottom:10px;">
                · 覆盖基地：${(t.sites || []).join(" / ")}<br/>
                · 默认装备协议：<code>${t.plc_default}</code> (${t.edge_status})<br/>
                · 实测/预期年化净收益：<strong>${t.annual_roi}</strong>
              </div>
              <button class="${isCur ? "wx-tool-btn" : "wx-send-btn"}" style="width:100%;" onclick="wxSwitchTenant('${t.tenant_id}');WX_NAV_TAB='chats';">
                ${isCur ? "💬 返回该企业微信协同主界面" : "⚡ 一键切换至该行业企业空间"}
              </button>
            </div>`;
        }).join("")}
      </div>

      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:16px;">
        <div style="font-size:14px;font-weight:700;margin-bottom:8px;">🛡 工业级外放交付三级商业 SKU 与功能安全承诺</div>
        <table class="data-table">
          <thead><tr><th>商业化版本 SKU</th><th>适用客户场景</th><th>硬件与私有化形态</th><th>核心交付能力</th><th>标准商业授权参考</th></tr></thead>
          <tbody>
            <tr><td><strong>Standard 标准版</strong></td><td>单车间改造 / 新线快速验证</td><td>本地工控一体机 + 4×边缘盒</td><td>微信协同端 + 1个行业包 + 4名AI员工 + 影子/HITL闭环</td><td><strong>¥68万/年</strong> 或 ¥158万买断</td></tr>
            <tr><td><strong>Enterprise 集团版</strong></td><td>森麒麟等跨国多基地龙头</td><td>私有GPU集群 + 跨国TM-NPU节点</td><td>全量8名AI员工 + 3D CAE联算 + 多品牌AutoPLC + k=10跨厂迁移</td><td><strong>¥280万~480万/基地</strong></td></tr>
            <tr><td><strong>OEM 装备预装版</strong></td><td>密炼/涂布/注塑主机厂预装</td><td>随新机PLC柜预装 3.65-Bit 模块</td><td>嵌入式硬实时推理 + 2ms硬件看门狗回退PID + 运维小程序SDK</td><td><strong>¥1.5万~3.5万/台套</strong></td></tr>
          </tbody>
        </table>
      </div>
    </section>
  `;
}

/* ================= 5. Interactive Event & API Handlers ================= */
function wxSwitchNav(tab) {
  WX_NAV_TAB = tab;
  WX_SHOW_ROLE_MENU = false;
  renderEnterpriseOsTab();
}

function wxToggleRoleMenu(ev) {
  if (ev) ev.stopPropagation();
  WX_SHOW_ROLE_MENU = !WX_SHOW_ROLE_MENU;
  WX_SHOW_AT_MENU = false;
  WX_SHOW_QUICK_MENU = false;
  renderEnterpriseOsTab();
}

function wxSelectLoginIdentity(id) {
  WX_LOGIN_ID = id;
  WX_SHOW_ROLE_MENU = false;
  renderEnterpriseOsTab();
}

function wxCloseFloatingMenus() {
  if (WX_SHOW_ROLE_MENU || WX_SHOW_AT_MENU || WX_SHOW_QUICK_MENU) {
    WX_SHOW_ROLE_MENU = false;
    WX_SHOW_AT_MENU = false;
    WX_SHOW_QUICK_MENU = false;
    renderEnterpriseOsTab();
  }
}

function wxOpenSession(type, id) {
  WX_NAV_TAB = "chats";
  WX_ACTIVE_SESSION = { type, id };
  WX_UNREAD[id] = 0;
  if (type === "member") WX_DRAWER_MEMBER_ID = id;
  renderEnterpriseOsTab();
}

function wxInsertAtAgent(agentName) {
  WX_SHOW_AT_MENU = false;
  renderEnterpriseOsTab().then(() => {
    const inp = document.getElementById("wx-chat-input");
    if (inp) {
      inp.value = `@${agentName} ` + inp.value;
      inp.focus();
    }
  });
}

function wxUseQuickPrompt(text) {
  WX_SHOW_QUICK_MENU = false;
  renderEnterpriseOsTab().then(() => {
    const inp = document.getElementById("wx-chat-input");
    if (inp) {
      inp.value = text;
      inp.focus();
    }
  });
}

async function wxSendChatMessage() {
  const inp = document.getElementById("wx-chat-input");
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  inp.value = "";
  const me = wxGetCurrentIdentity();

  WX_TYPING_HINT = "🤖 AI 数字员工正在调用 A6000 仿真与自进化引擎计算物理指标与 PLC 安全代码...";
  renderEnterpriseOsTab();

  await new Promise((r) => setTimeout(r, 320));
  if (WX_ACTIVE_SESSION.type === "group") {
    await fetch("/api/enterprise/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group_id: WX_ACTIVE_SESSION.id, sender: me.name, text }),
    });
  } else {
    await fetch("/api/enterprise/member_chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: WX_ACTIVE_SESSION.id, sender: me.name, text }),
    });
  }
  const stRes = await fetch("/api/enterprise/state");
  ENT_STATE = await stRes.json();
  WX_TYPING_HINT = "";
  renderEnterpriseOsTab();
}

async function wxApproveTaskInChat(groupId, taskId) {
  const me = wxGetCurrentIdentity();
  const approverLabel = `${me.name} (${me.role}·真人签核)`;
  await fetch("/api/enterprise/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ group_id: groupId, task_id: taskId, approver: approverLabel }),
  });
  const stRes = await fetch("/api/enterprise/state");
  ENT_STATE = await stRes.json();
  renderEnterpriseOsTab();
}

async function wxSwitchTenant(tenantId) {
  const res = await fetch("/api/enterprise/switch_tenant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tenant_id: tenantId }),
  });
  const d = await res.json();
  if (d.ok) {
    ENT_STATE = d.state;
    const firstWg = (ENT_STATE.workgroups && ENT_STATE.workgroups[0] && ENT_STATE.workgroups[0].group_id) || "wg_thailand_rescue";
    WX_ACTIVE_SESSION = { type: "group", id: firstWg };
    renderEnterpriseOsTab();
  }
}


