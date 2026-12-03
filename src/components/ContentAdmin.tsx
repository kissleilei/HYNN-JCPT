import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Database,
  Eye,
  EyeOff,
  FileText,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { PublicityRecord, PolicyDoc } from '../types/phase2';

const LS_PUB = 'hynn_demo_publicity_records';
const LS_POL = 'hynn_demo_policy_docs';
const LS_AUTH = 'hynn_demo_admin_auth';
const EVT = 'hynn-demo-content-changed';

function loadLS<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function notifyChange() {
  window.dispatchEvent(new Event(EVT));
}

interface ContentAdminProps {
  publicityRecords: PublicityRecord[];
  policyDocs: PolicyDoc[];
  onClose: () => void;
}

export const ContentAdmin: React.FC<ContentAdminProps> = ({
  publicityRecords,
  policyDocs,
  onClose,
}) => {
  const [authed, setAuthed] = useState<boolean>(() => localStorage.getItem(LS_AUTH) === '1');
  const [account, setAccount] = useState('');
  const [tab, setTab] = useState<'publicity' | 'policy'>('publicity');
  const [pub, setPub] = useState<PublicityRecord[]>(() => loadLS(LS_PUB, publicityRecords));
  const [pol, setPol] = useState<PolicyDoc[]>(() => loadLS(LS_POL, policyDocs));
  const [editingPub, setEditingPub] = useState<PublicityRecord | null>(null);
  const [editingPol, setEditingPol] = useState<PolicyDoc | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const flash = useCallback((msg: string) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const persistPub = useCallback((next: PublicityRecord[]) => {
    setPub(next);
    localStorage.setItem(LS_PUB, JSON.stringify(next));
    notifyChange();
  }, []);

  const persistPol = useCallback((next: PolicyDoc[]) => {
    setPol(next);
    localStorage.setItem(LS_POL, JSON.stringify(next));
    notifyChange();
  }, []);

  const doLogin = () => {
    localStorage.setItem(LS_AUTH, '1');
    setAuthed(true);
    flash('已进入演示后台');
  };

  const doLogout = () => {
    localStorage.removeItem(LS_AUTH);
    setAuthed(false);
    setAccount('');
  };

  const resetAll = () => {
    localStorage.removeItem(LS_PUB);
    localStorage.removeItem(LS_POL);
    setPub(publicityRecords);
    setPol(policyDocs);
    notifyChange();
    flash('已恢复为平台当前内容');
  };

  // ---------- 公示栏 CRUD ----------
  const savePub = (rec: PublicityRecord) => {
    const exists = pub.some((r) => r.id === rec.id);
    const next = exists ? pub.map((r) => (r.id === rec.id ? rec : r)) : [...pub, rec];
    persistPub(next);
    setEditingPub(null);
    flash(exists ? '公示记录已更新' : '公示记录已新增');
  };

  const deletePub = (id: string) => {
    if (!window.confirm('确认删除这条公示记录？')) return;
    persistPub(pub.filter((r) => r.id !== id));
    flash('公示记录已删除');
  };

  const togglePub = (id: string) => {
    const next = pub.map((r) =>
      r.id === id ? { ...r, isPublished: !r.isPublished } : r
    );
    persistPub(next);
    flash('发布状态已切换');
  };

  const newPub = (): PublicityRecord => ({
    id: `demo-pub-${Date.now()}`,
    recordNo: `DEMO-${Date.now().toString().slice(-6)}`,
    month: '2026-11',
    category: 'reward',
    title: '新建公示记录',
    employeeName: '',
    departmentName: '',
    gradeName: '嘉奖',
    points: 5,
    summary: '',
    lessonOrHighlight: '',
    isPublished: true,
    kudosCount: 0,
    ackCount: 0,
    authorUid: 'demo-admin',
  });

  // ---------- 制度规则 CRUD ----------
  const savePol = (doc: PolicyDoc) => {
    const exists = pol.some((p) => p.id === doc.id);
    const next = exists ? pol.map((p) => (p.id === doc.id ? doc : p)) : [...pol, doc];
    persistPol(next);
    setEditingPol(null);
    flash(exists ? '制度文档已更新' : '制度文档已新增');
  };

  const deletePol = (id: string) => {
    if (!window.confirm('确认删除这份制度文档？')) return;
    persistPol(pol.filter((p) => p.id !== id));
    flash('制度文档已删除');
  };

  const togglePol = (id: string) => {
    const next = pol.map((p) =>
      p.id === id ? { ...p, isPublished: !p.isPublished } : p
    );
    persistPol(next);
    flash('发布状态已切换');
  };

  const newPol = (): PolicyDoc => ({
    id: `demo-pol-${Date.now()}`,
    code: `DEMO-${Date.now().toString().slice(-6)}`,
    title: '新建制度文档',
    category: '奖惩制度',
    summary: '',
    content: '',
    orderIndex: pol.length + 1,
    isPublished: true,
    updatedByUid: 'demo-admin',
  });

  const stats = useMemo(
    () => ({
      pubTotal: pub.length,
      pubPublished: pub.filter((r) => r.isPublished).length,
      polTotal: pol.length,
      polPublished: pol.filter((p) => p.isPublished).length,
    }),
    [pub, pol]
  );

  // ---------- 假登录 ----------
  if (!authed) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-5">
          <div className="flex items-center justify-between">
            <span className="w-11 h-11 rounded-2xl bg-[#EEF5FF] text-[#1E62D0] flex items-center justify-center">
              <LockKeyhole className="w-5 h-5" />
            </span>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              aria-label="关闭"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-slate-900">内容管理后台</h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              演示登录：输入任意账号即可进入。此登录为临时占位，正式鉴权系统待接入。
            </p>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700">管理员账号（演示）</label>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="例如：综合管理部-罗德"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 focus:border-[#2F6FE4]"
            />
          </div>
          <button
            onClick={doLogin}
            className="w-full btn-brand px-4 py-2.5 text-sm font-medium rounded-xl"
          >
            进入后台
          </button>
          <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            演示模式：改动仅保存在本机浏览器，不会写入云端数据库。
          </div>
        </div>
      </div>
    );
  }

  // ---------- 公示栏编辑表单 ----------
  if (editingPub) {
    const r = editingPub;
    const set = <K extends keyof PublicityRecord>(k: K, v: PublicityRecord[K]) =>
      setEditingPub({ ...r, [k]: v });
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm p-4">
        <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 my-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Pencil className="w-4 h-4 text-[#1E62D0]" />
              {pub.some((x) => x.id === r.id) ? '编辑公示记录' : '新增公示记录'}
            </h2>
            <button onClick={() => setEditingPub(null)} className="p-1.5 text-slate-400 hover:text-slate-700" aria-label="关闭">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="记录编号" value={r.recordNo} onChange={(v) => set('recordNo', v)} />
            <Field label="月份" value={r.month} onChange={(v) => set('month', v)} placeholder="2026-11" />
            <SelectField label="类别" value={r.category} onChange={(v) => set('category', v as 'reward' | 'punishment')} options={[['reward', '正向表彰'], ['punishment', '惩处警示']]} />
            <SelectField label="等级" value={r.gradeName} onChange={(v) => set('gradeName', v)} options={[['表扬', '表扬'], ['嘉奖', '嘉奖'], ['记功', '记功'], ['记大功', '记大功'], ['警告', '警告'], ['记过', '记过']]} />
            <Field label="员工姓名" value={r.employeeName} onChange={(v) => set('employeeName', v)} />
            <Field label="部门" value={r.departmentName} onChange={(v) => set('departmentName', v)} />
            <div className="sm:col-span-2">
              <Field label="标题" value={r.title} onChange={(v) => set('title', v)} />
            </div>
            <NumberField label="积分" value={r.points} onChange={(v) => set('points', v)} />
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">事迹简介</label>
              <textarea value={r.summary} onChange={(e) => set('summary', e.target.value)} rows={3} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 resize-y" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">宣导亮点 / 复盘教训</label>
              <textarea value={r.lessonOrHighlight || ''} onChange={(e) => set('lessonOrHighlight', e.target.value)} rows={2} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 resize-y" />
            </div>
            <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={r.isPublished} onChange={(e) => set('isPublished', e.target.checked)} className="w-4 h-4 accent-[#1E62D0]" />
              公开发布（取消勾选则对外隐藏）
            </label>
          </div>
          <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100">
            <button onClick={() => setEditingPub(null)} className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl">取消</button>
            <button onClick={() => savePub(r)} className="px-4 py-2 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-xl inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> 保存
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- 制度文档编辑表单 ----------
  if (editingPol) {
    const d = editingPol;
    const set = <K extends keyof PolicyDoc>(k: K, v: PolicyDoc[K]) =>
      setEditingPol({ ...d, [k]: v });
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm p-4">
        <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 my-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Pencil className="w-4 h-4 text-[#1E62D0]" />
              {pol.some((x) => x.id === d.id) ? '编辑制度文档' : '新增制度文档'}
            </h2>
            <button onClick={() => setEditingPol(null)} className="p-1.5 text-slate-400 hover:text-slate-700" aria-label="关闭">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="制度编号" value={d.code} onChange={(v) => set('code', v)} />
            <Field label="分类" value={d.category} onChange={(v) => set('category', v)} />
            <div className="sm:col-span-2"><Field label="标题" value={d.title} onChange={(v) => set('title', v)} /></div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">摘要</label>
              <textarea value={d.summary} onChange={(e) => set('summary', e.target.value)} rows={2} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 resize-y" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">正文</label>
              <textarea value={d.content} onChange={(e) => set('content', e.target.value)} rows={8} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 resize-y" />
            </div>
            <NumberField label="排序" value={d.orderIndex} onChange={(v) => set('orderIndex', v)} />
            <label className="flex items-center gap-2 text-xs text-slate-700 self-end pb-2">
              <input type="checkbox" checked={d.isPublished} onChange={(e) => set('isPublished', e.target.checked)} className="w-4 h-4 accent-[#1E62D0]" />
              公开发布
            </label>
          </div>
          <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100">
            <button onClick={() => setEditingPol(null)} className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl">取消</button>
            <button onClick={() => savePol(d)} className="px-4 py-2 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-xl inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> 保存
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- 主面板 ----------
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-5xl mx-auto bg-slate-50 rounded-2xl shadow-xl border border-slate-200 my-2">
        {/* 演示模式提示条 */}
        <div className="flex items-center justify-between gap-3 px-5 py-2.5 bg-amber-50 border-b border-amber-200 rounded-t-2xl">
          <div className="flex items-center gap-2 text-[11px] text-amber-800">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>演示模式 · 改动仅保存在本机浏览器，不会写入云端数据库 · 登录系统待接入</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={resetAll} className="text-[11px] font-medium text-amber-800 hover:text-amber-950 inline-flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> 恢复线上内容
            </button>
            <span className="w-px h-3 bg-amber-300" />
            <button onClick={doLogout} className="text-[11px] font-medium text-amber-800 hover:text-amber-950 inline-flex items-center gap-1">
              <LogOut className="w-3 h-3" /> 退出
            </button>
          </div>
        </div>

        {/* 头部 */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-white">
          <div>
            <h1 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Database className="w-4.5 h-4.5 text-[#1E62D0]" /> 内容管理后台
            </h1>
            <p className="text-[11px] text-slate-500 mt-0.5">维护对外公示栏与制度与规则内容 · 当前账号：{account || '演示管理员'}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg" aria-label="关闭">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab 切换 */}
        <div className="flex gap-1 px-5 pt-4">
          <TabButton active={tab === 'publicity'} onClick={() => setTab('publicity')} icon={Award} label="公示栏管理" count={stats.pubTotal} />
          <TabButton active={tab === 'policy'} onClick={() => setTab('policy')} icon={BookOpen} label="制度与规则管理" count={stats.polTotal} />
        </div>

        {/* 统计条 */}
        <div className="px-5 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <StatCard label="公示记录" value={stats.pubTotal} tone="brand" />
            <StatCard label="公示已发布" value={stats.pubPublished} tone="emerald" />
            <StatCard label="制度文档" value={stats.polTotal} tone="brand" />
            <StatCard label="制度已发布" value={stats.polPublished} tone="emerald" />
          </div>
        </div>

        {/* 内容区 */}
        <div className="px-5 pb-6">
          {tab === 'publicity' ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-700">公示记录列表</span>
                <button onClick={() => setEditingPub(newPub())} className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-lg inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> 新增公示
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-[46vh] overflow-y-auto">
                {pub.length === 0 && <Empty text="暂无公示记录，点击右上角新增" />}
                {pub.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60">
                    <span className={`w-1.5 h-9 rounded-full shrink-0 ${r.category === 'reward' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900 truncate">{r.title}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${r.category === 'reward' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {r.category === 'reward' ? '表彰' : '警示'}
                        </span>
                        {!r.isPublished && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">已隐藏</span>}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {r.recordNo} · {r.month} · {r.employeeName || '—'}{r.departmentName ? ` / ${r.departmentName}` : ''} · {r.points > 0 ? '+' : ''}{r.points}分
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <IconBtn title={r.isPublished ? '隐藏' : '发布'} onClick={() => togglePub(r.id)} icon={r.isPublished ? Eye : EyeOff} />
                      <IconBtn title="编辑" onClick={() => setEditingPub({ ...r })} icon={Pencil} />
                      <IconBtn title="删除" onClick={() => deletePub(r.id)} icon={Trash2} danger />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-700">制度文档列表</span>
                <button onClick={() => setEditingPol(newPol())} className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-lg inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> 新增制度
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-[46vh] overflow-y-auto">
                {pol.length === 0 && <Empty text="暂无制度文档，点击右上角新增" />}
                {pol.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60">
                    <span className="w-8 h-8 rounded-lg bg-[#EEF5FF] text-[#1E62D0] flex items-center justify-center text-[11px] font-semibold shrink-0">{p.orderIndex}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900 truncate">{p.title}</span>
                        {!p.isPublished && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">已隐藏</span>}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">{p.code} · {p.category} · {p.summary || '无摘要'}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <IconBtn title={p.isPublished ? '隐藏' : '发布'} onClick={() => togglePol(p.id)} icon={p.isPublished ? Eye : EyeOff} />
                      <IconBtn title="编辑" onClick={() => setEditingPol({ ...p })} icon={Pencil} />
                      <IconBtn title="删除" onClick={() => deletePol(p.id)} icon={Trash2} danger />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1.5">
            <ChevronRight className="w-3 h-3" /> 改动会立即反映到本机打开的公示栏 / 制度与规则页面（刷新即可见）。
          </p>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 bg-slate-900 text-white text-xs rounded-xl shadow-lg inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
};

// ---------------- 小组件 ----------------

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; placeholder?: string }> = ({ label, value, onChange, placeholder }) => (
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 focus:border-[#2F6FE4]" />
  </div>
);

const NumberField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>
    <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 focus:border-[#2F6FE4]" />
  </div>
);

const SelectField: React.FC<{ label: string; value: string; onChange: (v: string) => void; options: [string, string][] }> = ({ label, value, onChange, options }) => (
  <div>
    <label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 bg-white">
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  </div>
);

const TabButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string; count: number }> = ({ active, onClick, icon: Icon, label, count }) => (
  <button onClick={onClick} className={`px-3.5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors ${active ? 'bg-[#EEF5FF] text-[#1E62D0]' : 'text-slate-600 hover:bg-slate-100'}`}>
    <Icon className="w-3.5 h-3.5" /> {label}
    <span className={`text-[10px] px-1.5 py-0.5 rounded ${active ? 'bg-[#1E62D0]/10' : 'bg-slate-100'}`}>{count}</span>
  </button>
);

const StatCard: React.FC<{ label: string; value: number; tone: 'brand' | 'emerald' }> = ({ label, value, tone }) => (
  <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
    <div className="text-[11px] text-slate-500">{label}</div>
    <div className={`text-lg font-semibold mt-0.5 ${tone === 'emerald' ? 'text-emerald-700' : 'text-[#1E62D0]'}`}>{value}</div>
  </div>
);

const IconBtn: React.FC<{ title: string; onClick: () => void; icon: React.ComponentType<{ className?: string }>; danger?: boolean }> = ({ title, onClick, icon: Icon, danger }) => (
  <button onClick={onClick} title={title} aria-label={title} className={`p-1.5 rounded-lg border transition-colors ${danger ? 'text-rose-600 border-slate-200 hover:bg-rose-50 hover:border-rose-200' : 'text-slate-500 border-slate-200 hover:text-[#1E62D0] hover:bg-[#EEF5FF]'}`}>
    <Icon className="w-3.5 h-3.5" />
  </button>
);

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="px-4 py-10 text-center text-xs text-slate-400">{text}</div>
);
