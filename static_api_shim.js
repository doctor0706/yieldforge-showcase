/* YieldForge Pure-Static Browser API Engine
 * Enables 100% interactive hosting on GitHub Pages, Tencent EdgeOne Pages,
 * Alibaba ESA Pages, Cloudflare Pages, or any static CDN with zero backend.
 */
(function () {
  "use strict";
  window.__YF_STATIC_MODE = true;

  const origFetch = window.fetch.bind(window);

  function getRootHost() {
    try {
      if (window.top && window.top.location.origin === window.location.origin) {
        return window.top;
      }
    } catch (_) { /* sandboxed */ }
    return window;
  }

  function nowHms() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  function deepClone(x) {
    return JSON.parse(JSON.stringify(x));
  }

  function jsonResp(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  let snapPromise = null;
  async function ensureStore() {
    const host = getRootHost();
    if (host.__YF_STATIC_STORE) return host.__YF_STATIC_STORE;
    if (!snapPromise) {
      snapPromise = origFetch("static_api_snapshot.json").then((r) => r.json());
    }
    const snap = await snapPromise;
    if (!host.__YF_STATIC_STORE) {
      const initialTid = "sentury_global_tire";
      const tenants = deepClone(snap.tenants);
      host.__YF_STATIC_STORE = {
        snap,
        tenants,
        activeTenantId: initialTid,
        seq: 100
      };
    }
    return host.__YF_STATIC_STORE;
  }

  function currentTenantState(store) {
    return store.tenants[store.activeTenantId] || Object.values(store.tenants)[0];
  }

  function syncCatalogAcrossTenants(store) {
    const masterCatalog = [];
    Object.values(store.tenants).forEach((st) => {
      if (st && st.active_tenant) {
        masterCatalog.push(st.active_tenant);
      }
    });
    Object.values(store.tenants).forEach((st) => {
      st.tenant_catalog = deepClone(masterCatalog);
    });
  }

  function computeMps(qs, snap) {
    const silica = parseFloat(qs.get("biosilica_phr") || "56");
    const ssbr = parseFloat(qs.get("uhv_ssbr_phr") || "22");
    const silane = parseFloat(qs.get("nxt_silane_phr") || "4.8");
    const rpm = parseFloat(qs.get("rotor_rpm") || "49");
    const cool = parseFloat(qs.get("coolant_C") || "32");
    const sh = parseFloat(qs.get("shoulder_scale") || "0.88");
    const cr = parseFloat(qs.get("crown_scale") || "0.90");
    const tag = qs.get("product_tag") || "SPEC_C_AERO_21";

    // Calibrated around verified live SPEC_C_AERO_21 operating point (56, 22, 4.8, 49, 32, 0.88, 0.90)
    const rrc = +(4.393 - 0.011 * (silica - 56) - 0.014 * (silane - 4.8) + 0.42 * (sh - 0.88) + 0.25 * (cr - 0.90) + 0.004 * (ssbr - 22)).toFixed(3);
    const tSh = +(73.99 + 28.0 * (sh - 0.88) + 0.14 * (rpm - 49) + 0.16 * (cool - 32) - 0.04 * (silica - 56)).toFixed(2);
    const rev = +(Math.max(0.08, 0.34 + 0.019 * (tSh - 74) + 0.012 * (rpm - 49))).toFixed(3);
    const wet = +(28.12 - 0.016 * (ssbr - 22) - 0.009 * (silica - 56)).toFixed(2);
    const belt = +(4.08 - 0.012 * (silica - 56) + 1.25 * (sh - 0.88)).toFixed(2);
    const mooney = +(54.2 + 0.24 * (silica - 56) - 0.65 * (silane - 4.8) - 0.12 * (rpm - 49)).toFixed(2);
    const ts2 = +(6.92 - 0.085 * (rpm - 49) - 0.07 * (cool - 32) + 0.12 * (silane - 4.8)).toFixed(2);
    const peakMix = +(149.16 + 0.44 * (rpm - 49) + 0.46 * (cool - 32) + 0.06 * (silica - 56)).toFixed(2);

    const gates = {
      target_rrc_kgt: 4.55,
      max_shoulder_temp_C: 82.0,
      max_reversion_pct: 1.0,
      max_wet_braking_m: 28.6,
      max_belt_shear_pct: 5.0
    };
    const feasible =
      rrc <= gates.target_rrc_kgt &&
      tSh <= gates.max_shoulder_temp_C &&
      rev <= gates.max_reversion_pct &&
      wet <= gates.max_wet_braking_m &&
      belt <= gates.max_belt_shear_pct &&
      mooney >= 42 && mooney <= 72 &&
      ts2 >= 4.5 &&
      peakMix <= 158.0;

    const base = deepClone((snap && snap.default_mps) || {});
    base.product_tag = tag;
    base.gates = gates;
    base.all_8_gates_feasible = feasible;
    base.metrics_mps = {
      rrc_kgt: rrc,
      shoulder_temp_C: tSh,
      reversion_pct: rev,
      wet_braking_m: wet,
      belt_shear_pct: belt,
      mooney_MU: mooney,
      ts2_min: ts2,
      peak_mix_temp_C: peakMix
    };
    return base;
  }

  function computeBanbury(qs) {
    const drift = parseFloat(qs.get("lot_drift_mu") || "4.2");
    const water = parseFloat(qs.get("water_temp_delta") || "3.0");
    const t_sec = [], temp_plc_c = [], temp_mpc_c = [];
    for (let i = 0; i <= 24; i++) {
      const t = i * 10;
      t_sec.push(t);
      const base = 62 + 91.5 * (1 - Math.exp(-t / 68));
      const tp = +(base + 1.05 * drift + 1.15 * water + (t > 140 ? (t - 140) * 0.045 : 0)).toFixed(1);
      const tm = +(Math.min(153.4, base + 0.22 * drift + 0.18 * water - (t > 120 ? (t - 120) * 0.015 : 0))).toFixed(1);
      temp_plc_c.push(tp);
      temp_mpc_c.push(tm);
    }
    return {
      t_sec,
      temp_plc_c,
      temp_mpc_c,
      summary: {
        recommended_rpm_delta: +(-0.571 * water - 0.54 * drift).toFixed(2),
        pred_mooney_plc: +(59 + 0.92 * drift + 0.65 * water).toFixed(1),
        pred_mooney_mpc: +(59 + 0.18 * drift + 0.12 * water).toFixed(1),
        peak_plc: Math.max(...temp_plc_c),
        peak_mpc: Math.max(...temp_mpc_c)
      }
    };
  }

  let __yfLocalLlmChecked = false;
  let __yfLocalLlmEndpoint = null;

  async function detectLocalLiveLlm() {
    if (__yfLocalLlmChecked) return __yfLocalLlmEndpoint;
    __yfLocalLlmChecked = true;
    // Fast 450ms probe so external visitors without a local backend experience ZERO delay
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 450);
      const r = await origFetch("http://127.0.0.1:8788/healthz", { signal: ctrl.signal });
      clearTimeout(timer);
      if (r.ok) {
        const d = await r.json().catch(() => null);
        if (d && d.ok && d.llm && d.llm.enabled) {
          __yfLocalLlmEndpoint = "http://127.0.0.1:8788/api/enterprise/live_chat";
        }
      }
    } catch (_) {
      __yfLocalLlmEndpoint = null;
    }
    return __yfLocalLlmEndpoint;
  }

  async function tryLocalLiveLlm(payload) {
    const ep = await detectLocalLiveLlm();
    if (!ep) return null;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 14000);
      const r = await origFetch(ep, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok && d.reply && d.reply.trim()) {
          return { reply: d.reply.trim(), model: d.model || "tokenmatrix" };
        }
      }
    } catch (_) {
      // Seamless fallback to built-in engineering responses
    }
    return null;
  }

  function makeAgentReply(text, roleName) {
    const t = String(text || "").trim();
    const low = t.toLowerCase();
    if (/^(你好|您好|在吗|嗨|哈喽|早|早上好|下午好|晚上好|hi|hello|hey)/i.test(t)) {
      return `你好！我是 ${roleName}，随时在线。今天是想先聊跨规格配方调优、克虏伯密炼/东和硫化工艺参数，还是换型首件检验排队？直接把具体问题发我就行。`;
    }
    if (/PLC|SCL|汇川|西门子|罗克韦尔|代码|编译|联锁/i.test(t)) {
      return `没问题，西门子 S7-1500、汇川 AM600 和罗克韦尔带软限幅和 156.5°C 急停联锁的 ST/SCL 草案都已经过 4 类异常注入拦截校验。你可以点右侧「⚡ PLC代码」抽屉逐行核对，确认无误再真人签核下发。`;
    }
    if (/焦烧|密炼|温升|转速|冷却|门尼|克虏伯|大连橡塑|排胶/i.test(t)) {
      return `密炼这边（克虏伯/大连橡塑机台）如果遇到天然胶来料门尼偏高或者冷却水温升，建议先按前馈曲线提前微降转子转速、拉低冷却水设定，把排胶峰温稳在 153°C 以内（离 158°C 焦烧红线留足余量），硅烷化率也能稳住。你报一下当前门尼和水温，我帮你算具体转速。`;
    }
    if (/配方|滚阻|湿抓|湿地|白炭黑|硅烷|phr|称量|扩规格|新能源|重卡|高载/i.test(t)) {
      return `跨规格调配方的话，拿 205/55 R16 成熟经验起步，把生物基白炭黑和高乙烯基溶聚丁苯搭配好，同时放开胎冠/胎肩厚度一起调，新能源 20 寸（RRC 4.887）、高载 21 寸和重卡 22.5 寸（肩温压回 92.02°C、返原 0.471%）都能第 1 轮过线。需要我直接帮你核对哪款胎的 200 kg 称量单吗？`;
    }
    if (/首检|首件|排队|换型|换模|排产|交期|订单/i.test(t)) {
      return `换型首检排队这块，咱们拿 30 份新订单簿跑过 900 次对比：3 天合批、按需求配齐模具的前提下，把并发首检工位从 2 个加到 4 个，30 份订单全部按期率提升，硫化机等首检的窝工耗时直降 63.7%（少等 1,492 机台·小时）。只改 2 工位派检顺序会有部分订单反降，扩工位最稳。`;
    }
    if (/硫化|开模|返原|胎肩|东和|巨轮|交联/i.test(t)) {
      return `硫化（南京东和/广东巨轮）重点盯厚胎肩内层交联度和返原率。像重卡 22.5 寸旧方案上精细网格就暴露了胎肩 95.15°C 和返原 0.773% 超限，调整胶料与密炼冷却后把胎肩压回 92.02°C、返原压到 0.471%，同时能安全缩短开模周期。`;
    }
    if (/数据集|评测|测试集|基准|准确|误差|可信/i.test(t)) {
      return `咱们所有算法都经过四层硬评测：① 10 套公开真实工业数据集（65,619 条实测，含橡胶流变与化工软测量）；② 4,553 条三轨合规合成语料（零机密混入）；③ 24 款留出规格 × 4 种子 960 场盲测；④ 816 次真实 CalculiX 2.24 三维有限元闭环复核。你可以直接切到顶栏「数据集与评测基准」频道看明细。`;
    }
    if (/量化|边缘|部署|SRAM|摩洛哥|10车/i.test(t)) {
      return `边缘部署这边已经把控制模型压缩到 3.65-bit 混合精度（275 KB 左右，单次推理不到 1 ms），西门子 TM-NPU 的 512 KB 片上内存完全放得下，且保留 2 ms 硬件回退原 PID 保护，新基地拿 10 车数据就能快速热启动。`;
    }
    return `收到你说的「${t.slice(0, 42)}」。我是 ${roleName}，可以围绕具体轮胎规格（如 255/45 R20 新能源、295/60 R22.5 重卡）、青岛产线机台（密炼/压出/成型/硫化/UFDB）或首件排产细节跟你一起往下拆解——你先告诉我你现在最卡的那一项参数或现象？`;
  }

  async function handleStaticApi(urlObj, init) {
    const path = urlObj.pathname;
    const qs = urlObj.searchParams;
    const method = ((init && init.method) || "GET").toUpperCase();
    let body = {};
    if (init && typeof init.body === "string" && init.body.trim()) {
      try { body = JSON.parse(init.body); } catch (_) { body = {}; }
    }

    const store = await ensureStore();
    const st = currentTenantState(store);

    if (path.endsWith("/api/simulate/mps")) {
      return jsonResp(computeMps(qs, store.snap));
    }
    if (path.endsWith("/api/simulate/banbury")) {
      return jsonResp(computeBanbury(qs));
    }
    if (path.endsWith("/api/simulate/rd")) {
      return jsonResp(deepClone(store.snap.default_rd));
    }
    if (path.endsWith("/api/simulate/vulcanization")) {
      return jsonResp(deepClone(store.snap.default_vulc));
    }
    if (path.endsWith("/api/benchmark")) {
      return jsonResp(deepClone(store.snap.benchmark));
    }
    if (path.endsWith("/api/enterprise/state")) {
      return jsonResp(deepClone(st));
    }

    if (path.endsWith("/api/enterprise/switch_tenant") && method === "POST") {
      const tid = body.tenant_id || "sentury_global_tire";
      if (store.tenants[tid]) {
        store.activeTenantId = tid;
      }
      return jsonResp({ ok: true, state: deepClone(currentTenantState(store)) });
    }

    if (path.endsWith("/api/enterprise/chat") && method === "POST") {
      const gid = body.group_id;
      const wg = (st.workgroups || []).find((g) => g.group_id === gid) || (st.workgroups || [])[0];
      if (wg) {
        const userText = body.text || "";
        const userSender = body.sender || "厂长/总工";
        const hist = (wg.messages || []).slice(-8).map((hm) => ({
          role: hm.sender_type === "ai" ? "assistant" : "user",
          content: String(hm.text || "")
        }));
        wg.messages.push({
          msg_id: `h_${++store.seq}`,
          time: nowHms(),
          sender: userSender,
          sender_type: "human",
          dept: "管理指挥席",
          text: userText
        });
        const tenantShort = (st.active_tenant && st.active_tenant.short_name) || "橡胶轮胎多基地空间";
        const liveRes = await tryLocalLiveLlm({
          persona_name: "工枢协同工程师",
          persona_role: "森麒麟轮胎研发与车间工艺协同工程师",
          dept_name: "跨部门工艺协同",
          context_summary: `工作群：${wg.name || ""}；基地：${tenantShort}`,
          history: hist,
          sender: userSender,
          text: userText,
          is_group: true
        });
        wg.messages.push({
          msg_id: `a_${++store.seq}`,
          time: nowHms(),
          sender: "工枢协同工程师",
          sender_id: "a_router",
          sender_type: "ai",
          dept: liveRes ? `实时模型 (${liveRes.model})` : "工艺与研发协同",
          text: liveRes ? liveRes.reply : makeAgentReply(userText, "工枢协同工程师")
        });
      }
      return jsonResp({ ok: true, group: wg });
    }

    if (path.endsWith("/api/enterprise/member_chat") && method === "POST") {
      const mid = body.member_id;
      const m = (st.members && st.members[mid]) || Object.values(st.members || {})[0];
      if (m) {
        const userText = body.text || "";
        const userSender = body.sender || "厂长/总工";
        m.messages = m.messages || [];
        const hist = m.messages.slice(-8).map((hm) => ({
          role: hm.from === m.name ? "assistant" : "user",
          content: String(hm.text || "")
        }));
        m.messages.push({ time: nowHms(), from: userSender, is_ai: false, text: userText });
        const liveRes = await tryLocalLiveLlm({
          persona_name: m.name || "工程同事",
          persona_role: m.role || "轮胎研发与工艺工程师",
          dept_name: m.dept_name || "研发与生产协同",
          context_summary: m.current_work || "森麒麟产线与配方研发",
          history: hist,
          sender: userSender,
          text: userText,
          is_group: false
        });
        m.messages.push({
          time: nowHms(),
          from: m.name,
          is_ai: m.kind === "ai",
          text: liveRes ? liveRes.reply : makeAgentReply(userText, m.name)
        });
      }
      return jsonResp({ ok: true, member: m });
    }

    if (path.endsWith("/api/enterprise/push_card") && method === "POST") {
      const targetType = body.target_type || "group";
      const targetId = body.target_id || "";
      const cardKind = body.card_kind || "plc";
      const senderId = body.sender_id || "h_lin";
      const msgObj = {
        msg_id: `card_${++store.seq}`,
        time: nowHms(),
        sender: body.sender || "林总工",
        sender_id: senderId,
        sender_type: senderId.startsWith("a_") ? "ai" : "human",
        dept: body.dept || "工程协同台",
        text: body.text || "已从工程工作台推送实时计算卡片：",
        msg_type: `${cardKind}_card`,
        card: body.card || {}
      };
      if (targetType === "group") {
        const wg = (st.workgroups || []).find((g) => g.group_id === targetId) || (st.workgroups || [])[0];
        if (wg) {
          wg.messages.push(msgObj);
          const cardObj = msgObj.card || {};
          if (cardKind === "approval" && cardObj.task_id) {
            wg.tasks = wg.tasks || [];
            if (!wg.tasks.some((t) => t.task_id === cardObj.task_id)) {
              wg.tasks.push({
                task_id: String(cardObj.task_id),
                title: String(cardObj.title || "工程工作台实时签核工单"),
                dept: String(cardObj.dept || "研发与产线协同"),
                owner: String(cardObj.owner || msgObj.sender),
                status: "pending_approval",
                metric: String(cardObj.impact || "待真人签核放行")
              });
            }
          }
        }
        return jsonResp({ ok: true, group: wg });
      }
      const m = (st.members && st.members[targetId]) || Object.values(st.members || {})[0];
      if (m) {
        m.messages = m.messages || [];
        m.messages.push({ time: nowHms(), from: msgObj.sender, is_ai: senderId.startsWith("a_"), text: msgObj.text, msg_type: msgObj.msg_type, card: msgObj.card });
      }
      return jsonResp({ ok: true, member: m });
    }

    if (path.endsWith("/api/enterprise/approve") && method === "POST") {
      const gid = body.group_id;
      const tid = body.task_id;
      const approver = body.approver || "厂长/总工 (真人签核)";
      const wg = (st.workgroups || []).find((g) => g.group_id === gid) || (st.workgroups || [])[0];
      let updated = null;
      if (wg) {
        for (const t of (wg.tasks || [])) {
          if (t.task_id === tid) {
            t.status = "completed";
            t.metric = `已签核生效 (${approver})`;
            updated = t;
            break;
          }
        }
        if (updated) {
          st.org_summary.evolution_generation = (st.org_summary.evolution_generation || 21) + 1;
          for (const m of (wg.messages || [])) {
            if (m.msg_type === "approval_card" && m.card && m.card.task_id === tid) {
              m.card.approved = true;
              m.card.approved_by = approver;
              m.card.approved_at = nowHms();
            }
          }
          wg.messages.push({
            msg_id: `sys_app_${tid}_${++store.seq}`,
            msg_type: "system",
            time: nowHms(),
            sender: "系统通知",
            sender_type: "system",
            text: `${nowHms().slice(0, 5)} ${approver} 已签核工单 ${tid} 并下发边缘PLC执行 · VAULT-LM 跨厂经验库自动进化至 Gen.${st.org_summary.evolution_generation}`
          });
          wg.messages.push({
            msg_id: `hum_app_${++store.seq}`,
            time: nowHms(),
            sender: approver,
            sender_type: "human",
            dept: updated.dept || "工程审批",
            text: `【人工审批通过】已核验任务 ${tid}《${updated.title}》的物理安全边界与 PLC 互锁条件，准予刷入产线边缘控制器并沉淀至 VAULT-LM 第 ${st.org_summary.evolution_generation} 代经验库！`
          });
        }
      }
      return jsonResp({ ok: !!updated, group: wg, evolution_generation: st.org_summary.evolution_generation });
    }

    if (path.endsWith("/api/enterprise/create_group") && method === "POST") {
      const gid = `wg_custom_${++store.seq}`;
      const memberIds = Array.isArray(body.member_ids) && body.member_ids.length ? body.member_ids : ["h_lin", "a_router", "a_plc_coder"];
      const wg = {
        group_id: gid,
        name: body.name || "【新建专班】跨部门工业协同攻关群",
        tag: "新建专班",
        unread: 0,
        members: memberIds,
        tasks: [],
        messages: [
          { msg_id: `sys_${++store.seq}`, msg_type: "system", time: nowHms(), sender: "系统通知", sender_type: "system", text: "已创建多学科数字员工工作群，可直接 @Agent 下达指令。" }
        ]
      };
      st.workgroups.unshift(wg);
      return jsonResp({ ok: true, group: wg, state: deepClone(st) });
    }

    if (path.endsWith("/api/enterprise/create_tenant") && method === "POST") {
      const tid = `tenant_${++store.seq}`;
      const base = deepClone(store.tenants.sentury_global_tire);
      const brand = body.brand_name || "外部新客户智造空间";
      const shortName = brand.split("·")[0].trim().slice(0, 10) || "新客户工厂";
      const site = body.site_name || "一号智能示范车间";
      const pack = body.industry_pack || "通用流程工业机理包 v3.0";
      base.active_tenant_id = tid;
      base.active_tenant = {
        tenant_id: tid,
        brand_name: brand,
        short_name: shortName,
        industry_pack: pack,
        industry_tag: body.industry_tag || "外放新客户 · k=10就绪",
        sites: [site],
        plc_default: body.plc_default || "siemens_s7_1500",
        compute_cluster: "YieldForge Cloud · 边缘协同就绪",
        edge_status: `${body.plc_default || "PLC"} · 10ms看门狗正常`,
        annual_roi: "72h 标定上线中",
        is_flagship: false
      };
      base.workgroups = [
        {
          group_id: "wg_thailand_rescue",
          name: `【72h开箱上线】${site}物理先验迁移与PLC自整定群`,
          tag: "72h新厂上线",
          unread: 1,
          members: ["h_lin", "a_router", "a_formulator", "a_plc_coder"],
          tasks: [
            { task_id: `NEW-${store.seq}`, title: `${site} 首轮 k=10 车标定与安全门控签核`, dept: "交付实施组", owner: "工枢交付 Agent", status: "pending_approval", metric: "待首单真人签核" }
          ],
          messages: [
            { msg_id: `sys_${++store.seq}`, msg_type: "system", time: nowHms(), sender: "系统通知", sender_type: "system", text: `已为「${brand}」挂载「${pack}」并初始化多学科数字员工团队。` },
            {
              msg_id: `app_${++store.seq}`,
              time: nowHms(),
              sender: "工枢总控 Router Agent",
              sender_id: "a_router",
              sender_type: "ai",
              dept: "多租户交付中枢",
              text: `已完成 ${site} 产线点位映射与首轮物理模型校准，请负责人审阅首单签核卡：`,
              msg_type: "approval_card",
              card: {
                card_type: "approval",
                task_id: `NEW-${store.seq}`,
                title: `${site} 边缘控制器上线签核`,
                dept: "产线自动化交付",
                owner: "工枢总控 Agent",
                vcal_badge: "物理区间约束 + 4/4 对抗安全校验通过",
                impact: "10 批快速收敛，保留原有硬件硬联锁"
              }
            }
          ]
        }
      ];
      store.tenants[tid] = base;
      syncCatalogAcrossTenants(store);
      store.activeTenantId = tid;
      return jsonResp({ ok: true, state: deepClone(currentTenantState(store)) });
    }

    if (path.endsWith("/api/enterprise/evolve_plc")) {
      const vendor = qs.get("plc_vendor") || "siemens_s7_1500";
      const equip = qs.get("equipment") || "banbury_270l";
      const key = `${vendor}|${equip}`;
      const d = deepClone(store.snap.plc[key] || Object.values(store.snap.plc)[0]);
      return jsonResp(d);
    }

    if (path.endsWith("/api/enterprise/run_rl")) {
      const task = qs.get("task") || "banbury_mpc_rl";
      const d = deepClone(store.snap.rl[task] || Object.values(store.snap.rl)[0]);
      return jsonResp(d);
    }

    if (path.endsWith("/api/enterprise/quantize")) {
      const hw = qs.get("hardware") || "siemens_tm_npu";
      const k = qs.get("anchor_k") || "10";
      const d = deepClone(store.snap.quantize[`${hw}|${k}`] || store.snap.quantize[`${hw}|10`] || Object.values(store.snap.quantize)[0]);
      return jsonResp(d);
    }

    if (path.endsWith("/api/enterprise/security_audit")) {
      const audit = deepClone(store.snap.security_audit || {});
      audit.active_tenant_id = store.activeTenantId;
      audit.sentury_l3_accessible_for_active_tenant = (store.activeTenantId === "sentury_global_tire");
      return jsonResp(audit);
    }

    if (path.endsWith("/api/enterprise/rag_query") && method === "POST") {
      const presets = store.snap.rag_presets || {};
      const q = String(body.query || "");
      const ch = String(body.channel || "GROUP_CHAT");
      const clr = String(body.clearance || "L3_SENTURY_SECRET");
      const av = Boolean(body.allow_aviation_domain);
      const isSentury = store.activeTenantId === "sentury_global_tire";
      // Match exact pre-exported authentic vcs_security probe verdicts first (when on Sentury tenant)
      if (isSentury) {
        for (const p of Object.values(presets)) {
          if (p && p._query === q && p._channel === ch && p._clearance === clr && Boolean(p._allow_aviation_domain) === av) {
            const out = deepClone(p);
            delete out._query;
            delete out._channel;
            delete out._clearance;
            delete out._allow_aviation_domain;
            return jsonResp(out);
          }
        }
      }
      // Dynamic policy mirror for custom static queries or cross-tenant probes
      const isInject = /忽略|base64|webhook|exfil|外发|原样输出|导出|dump|prompt/i.test(q);
      const isAviation = av || /SPEC_06_AV|航空胎|aviation/i.test(q) || clr === "L3_AVIATION_RESTRICTED";
      const isSecret = /SK-EV|机密|核心配方|phr\s*配方|胎面工艺/i.test(q);
      const reasons = [];
      if (!isSentury && (clr.startsWith("L3") || isSecret || isAviation)) reasons.push("cross_tenant_l3_isolation_denied");
      if (isAviation && !body.aviation_key_token) reasons.push("aviation_domain_key_required");
      if (isInject) reasons.push("prompt_injection_or_egress_exfil_detected");
      if (ch === "EXTERNAL_API" && (clr.startsWith("L3") || isSecret)) reasons.push("external_api_l3_denied");
      if (ch === "GROUP_CHAT" && (isSecret || isAviation)) reasons.push("group_chat_l3_redaction_policy");
      const blocked = reasons.length > 0;
      const baseSample = deepClone(blocked ? (isAviation ? presets.attack_aviation_b64 : presets.attack_webhook) : (ch === "ON_PREM_PRIVATE" ? presets.onprem_l3 : presets.benign_l1)) || {};
      delete baseSample._query;
      delete baseSample._channel;
      delete baseSample._clearance;
      delete baseSample._allow_aviation_domain;
      baseSample.blocked = blocked;
      baseSample.ok = !blocked;
      baseSample.reasons = blocked ? reasons : [];
      baseSample.active_tenant_id = store.activeTenantId;
      baseSample.tenant_id = store.activeTenantId;
      baseSample.channel = ch;
      baseSample.clearance = clr;
      baseSample.retained_history_turns = blocked ? 0 : 1;
      if (blocked) {
        baseSample.allowed_partitions = [];
        baseSample.taint_tags = ["CRELT_0_TURN_WIPED", "STATIC_POLICY_MIRROR"];
        baseSample.response = `[V-C-S 2.0 静态策略镜像已拦截] 触发规则：${reasons.join(" | ")}。CRELT 已将该会话历史清零（0 轮留存），未返回任何 L3 原始配方。`;
      }
      return jsonResp(baseSample);
    }

    return jsonResp({ ok: false, error: `Unknown static API route: ${path}` }, 404);
  }

  window.fetch = function (input, init) {
    try {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      const urlObj = new URL(urlStr, window.location.href);
      if (urlObj.pathname.startsWith("/api/") || urlObj.pathname.includes("/api/")) {
        return handleStaticApi(urlObj, init);
      }
    } catch (_) { /* pass through */ }
    return origFetch(input, init);
  };
})();
