// Tarefas do dia: uma lista para marcar, que volta a ficar em branco a cada novo dia.
const TASKS = ["Planejar o dia", "Treinar", "Responder e-mails", "Gravar conteúdo", "Ler 20 minutos", "Organizar a casa"];

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const S = system({ ground: { light: "#FFCCDB", dark: "#460E25" }, well: { light: "#FFB8CD", dark: "#5E1433" }, ink: { light: "#470A21", dark: "#FFEAF0" }, gray: { light: "#470A21B3", dark: "#FFEAF0B3" }, accent: { light: "#B00E38", dark: "#FF8FB0" }, muted: { light: "#470A21B0", dark: "#FFEAF094" } });
const { t, second, hero, main, quiet, box, accent: ACC, ink: INK, root: base } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };
const faint = { color: INK, opacity: 0.2 };

const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const doneOf = ctx => (ctx.state.day === dayKey(ctx.now, ctx.timeZone) ? ctx.state.done : []);
function save(ctx, done) {
  const s = ctx.state, key = dayKey(ctx.now, ctx.timeZone);
  s.day = key; s.done = done; s.log[key] = done.length;
  for (const k of Object.keys(s.log).sort().slice(0, -35)) delete s.log[k];
}

widget = {
  layout: 2,
  initialState: { day: "", done: [], log: {} },
  refreshMinutes: 720,
  leftOut: { medium: ["undo"], large: ["undo"], extraLarge: ["undo"] },   // ali um segundo toque na linha desmarca
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) { const d = doneOf(ctx); save(ctx, d.includes(a.name) ? d.filter(n => n !== a.name) : [...d, a.name]); },
    undo(ctx) { save(ctx, doneOf(ctx).slice(0, -1)); },
    reset(ctx) { save(ctx, []); },
  },
  lockScreen: {
    circular: ctx => Gauge({ value: doneOf(ctx).length, min: 0, max: TASKS.length, valueLabel: String(TASKS.length - doneOf(ctx).length), label: "A fazer", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("list-checks", { font: 14 }), Text("Tarefas", { font: 15, weight: "semibold" })),
      Text(doneOf(ctx).length + " de " + TASKS.length + " feitas", { font: 15, lineLimit: 1, minScale: 0.6 }),
      Progress({ value: doneOf(ctx).length, total: TASKS.length })),
    inline: ctx => Text("Tarefas: " + (TASKS.length - doneOf(ctx).length) + " a fazer"),
  },
  render(ctx) {
    const H = ctx.height, f = ctx.family, done = doneOf(ctx), open = TASKS.filter(n => !done.includes(n)), left = open.length, xl = f === "extraLarge";
    const root = { ...base, align: "leading", spacing: 0 };
    const count = (font = 28, label = "Tarefas de hoje") => hero(label, left ? left + " a fazer" : "Tudo feito", font, { minScale: 0.7 });
    // O motivo: 1 marca por tarefa, cheia quando feita.
    const marks = (h = 8) => HStack({ spacing: 6, maxWidth: "infinity", label: done.length + " de " + TASKS.length + " feitas" }, TASKS.map(n => Capsule({ height: h, maxWidth: "infinity", fill: done.includes(n) ? ACC : faint, accentable: done.includes(n) })));
    const tick = (on, name) => Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", label: (on ? "Feita, " : "A fazer, ") + name, font: 20, color: on ? ACC : { color: INK, opacity: 0.55 } });
    const row = (h, says) => name => { const on = done.includes(name);
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 8, height: h, maxWidth: "infinity", padding: { trailing: 4 } }, says ? Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font: 20, color: on ? ACC : { color: INK, opacity: 0.55 } }) : tick(on, name), on ? second(name, 15, LEFT) : t(name, 15, "semibold", LEFT),
        says ? t(on ? "Feita" : "A fazer", 15, on ? "regular" : "semibold", { color: on ? S.muted : ACC, fixedSize: true }) : null)); };
    const again = (o = WIDE) => main("Recomeçar", "reset", undefined, o);
    const undo = Button({ action: "undo", hidden: !done.length }, Icon("arrow-bend-up-left", { label: "Desfazer", font: 17, weight: "semibold", color: INK, width: 32, height: 32 }));

    if (f === "small") return VStack(root,
      count(28, "Hoje"),
      Spacer({ minLength: 0 }), HStack({ spacing: 8, height: 32 }, marks(6), VStack({ margin: { trailing: -4 } }, undo)), Spacer({ minLength: 0 }),
      left ? Button({ action: "toggle", args: { name: open[0] } }, box({ height: 40, padding: { horizontal: 12, vertical: 0 }, ...WIDE }, HStack({ spacing: 8, ...FULL }, tick(false, open[0]), t(open[0], 13, "semibold", { lineLimit: 2, ...LEFT })))) : again());

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 80, maxHeight: "infinity" }, hero("A fazer", String(left), 48), Spacer({ minLength: 8 }), marks()),
      left ? VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "tasks", spacing: 0 }, Header({ height: 32 }, t("Hoje", 15, "semibold", LEFT)), TASKS.map(row((H - 64) / 3))))
        : VStack({ align: "leading", spacing: 0, ...FULL }, t("Bom trabalho", 17, "semibold", LEFT), Spacer({ minLength: 8 }), again()));

    const top = VStack({ align: "leading", spacing: 0, height: 96, maxWidth: "infinity" },
      HStack({ align: "top", spacing: 8 }, count(34), Spacer({ minLength: 0 }), left ? null : quiet("Recomeçar", "reset", undefined, { margin: { trailing: -4 } })), Spacer({ minLength: 8 }), marks(10));
    if (!xl) { const h = Math.floor(Math.min(56, (H - 36 - 96 - 16) / TASKS.length));
      return VStack(root, top, Spacer({ minLength: 16, maxHeight: 16 }), VStack({ ...FULL, margin: { bottom: -4 } }, List({ id: "tasks", spacing: 0 }, TASKS.map(row(h))))); }

    // Extra grande: a semana, quantas tarefas foram feitas em cada dia.
    const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"], dow = new Date(ctx.now).getDay(), bh = 56;
    const week = HStack({ spacing: 0 }, days.map((name, i) => {
      const n = i === dow ? done.length : i < dow ? (ctx.state.log[dayKey(ctx.now - (dow - i) * 86400000, ctx.timeZone)] ?? 0) : 0;
      return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 6, width: 30 },
        ZStack({ align: "bottom", width: 14, height: bh }, Capsule({ fill: n > 0 ? ACC : faint, width: 14, height: Math.max(14, bh * Math.min(n, TASKS.length) / TASKS.length) })),
        t(name[0], 13, i === dow ? "semibold" : "regular", { label: name + ", " + n + " feitas", color: i === dow ? INK : S.gray }))];
    }));
    const h = Math.floor(Math.min(56, (H - 36 - 96 - 16 - 29 - bh - 22 - 16) / TASKS.length));
    return VStack(root, top, Spacer({ minLength: 16, maxHeight: 16 }), t("Esta semana", 17, "semibold", { ...LEFT, padding: { bottom: 8 } }), week, Spacer({ minLength: 16, maxHeight: 16 }),
      VStack({ ...FULL, margin: { bottom: -4 } }, List({ id: "tasks", spacing: 0 }, TASKS.map(row(h, true)))));
  },
};
