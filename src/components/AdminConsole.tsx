import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Database,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogIn,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { PublicityRecord, PolicyDoc, OaSubmission, DingTalkMember } from '../types/phase2';
import { SectionHeader } from './SectionHeader';

type Module = 'dashboard' | 'publicity' | 'policy' | 'oa' | 'people';

interface AdminConsoleProps {
  user: { uid: string; email?: string | null; displayName?: string | null } | null;
  isAdmin: boolean;
  publicityRecords: PublicityRecord[];
  policyDocs: PolicyDoc[];
  oaSubmissions: OaSubmission[];
  dingtalkMembers: DingTalkMember[];
  publicityFromDb: boolean;
  directoryFromDb: boolean;
  busyAction: string | null;
  onSignIn: () => void;
  onClose: () => void;
  onSavePublicity: (rec: PublicityRecord, isNew: boolean) => Promise<void>;
  onDeletePublicity: (id: string) => Promise<void>;
  onSavePolicy: (doc: PolicyDoc, isNew: boolean) => Promise<void>;
  onDeletePolicy: (id: string) => Promise<void>;
}

const MODULES: { id: Module; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { id: 'dashboard', label: '数据概览', icon: LayoutDashboard, desc: '平台运营全景' },
  { id: 'publicity', label: '公示栏管理', icon: Award, desc: '奖惩公示内容' },
  { id: 'policy', label: '制度与规则', icon: BookOpen, desc: '制度文档与积分规则' },
  { id: 'oa', label: 'OA 审批', icon: ClipboardCheck, desc: '审批流转与归档' },
  { id: 'people', label: '人员档案', icon: Users, desc: '钉钉通讯录映射' },
];

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  user, isAdmin, publicityRecords, policyDocs, oaSubmissions, dingtalkMembers,
  publicityFromDb, directoryFromDb, busyAction, onSignIn, onClose,
  onSavePublicity, onDeletePublicity, onSavePolicy, onDeletePolicy,
}) => {
  const [module, setModule] = useState<Module>('dashboard');
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(() => sessionStorage.getItem('hynn_admin_pin_ok') === '1');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [editingPub, setEditingPub] = useState<PublicityRecord | null>(null);
  const [editingPol, setEditingPol] = useState<PolicyDoc | null>(null);
  const [search, setSearch] = useState('');

  const notify = useCallback((m: string) => setToast(m), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }, [toast]);

  const stats = useMemo(() => ({
    pubTotal: publicityRecords.length,
    pubReward: publicityRecords.filter(r => r.category === 'reward').length,
    pubPunish: publicityRecords.filter(r => r.category === 'punishment').length,
    pubKudos: publicityRecords.reduce((s, r) => s + (r.kudosCount || 0), 0),
    polTotal: policyDocs.length,
    polPublished: policyDocs.filter(p => p.isPublished).length,
    oaPending: oaSubmissions.filter(s => s.status !== 'executed_published' && s.status !== 'rejected').length,
    oaDone: oaSubmissions.filter(s => s.status === 'executed_published').length,
    people: dingtalkMembers.length,
  }), [publicityRecords, policyDocs, oaSubmissions, dingtalkMembers]);

  // PIN 门（轻量入口）：口令只挡界面，写入权限仍由 Firestore 规则 + isAdmin 控制
  const submitPin = () => {
    if (pinInput.trim() === 'hynn2026') {
      sessionStorage.setItem('hynn_admin_pin_ok', '1');
      setPinUnlocked(true);
      setPinError('');
    } else {
      setPinError('口令不正确，请重试');
      setPinInput('');
    }
  };
  if (!pinUnlocked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-8 space-y-5">
          <div className="flex items-center justify-between">
            <span className="w-12 h-12 rounded-2xl bg-[#EEF5FF] text-[#1E62D0] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg" aria-label="关闭"><X className="w-4 h-4" /></button>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-slate-900">管理后台</h1>
            <p className="text-xs text-slate-500 leading-relaxed">请输入管理口令进入后台。</p>
          </div>
          <div className="space-y-2">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => { setPinInput(e.target.value); setPinError(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') submitPin(); }}
              placeholder="管理口令"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30"
            />
            {pinError && <div className="text-xs text-rose-600">{pinError}</div>}
          </div>
          <button onClick={submitPin} className="w-full btn-brand px-4 py-2.5 text-sm font-medium rounded-xl">
            进入后台
          </button>
          <div className="text-[11px] text-slate-400 text-center">轻量口令门 · 数据存于企业云端数据库</div>
        </div>
      </div>
    );
  }

  const savePub = async (rec: PublicityRecord) => {
    try {
      await onSavePublicity(rec, !publicityRecords.some(r => r.id === rec.id));
      setEditingPub(null); notify('公示记录已保存到云端');
    } catch (e) { notify('保存失败：' + (e instanceof Error ? e.message : '未知错误')); }
  };
  const delPub = async (id: string) => {
    if (!window.confirm('确认从云端删除这条公示记录？')) return;
    try { await onDeletePublicity(id); notify('公示记录已删除'); }
    catch (e) { notify('删除失败：' + (e instanceof Error ? e.message : '未知错误')); }
  };
  const savePol = async (doc: PolicyDoc) => {
    try {
      await onSavePolicy(doc, !policyDocs.some(p => p.id === doc.id));
      setEditingPol(null); notify('制度文档已保存到云端');
    } catch (e) { notify('保存失败：' + (e instanceof Error ? e.message : '未知错误')); }
  };
  const delPol = async (id: string) => {
    if (!window.confirm('确认从云端删除这份制度文档？')) return;
    try { await onDeletePolicy(id); notify('制度文档已删除'); }
    catch (e) { notify('删除失败：' + (e instanceof Error ? e.message : '未知错误')); }
  };

  const filteredPub = publicityRecords.filter(r =>
    !search || r.title.includes(search) || r.employeeName.includes(search) || r.departmentName.includes(search)
  );
  const filteredPol = policyDocs.filter(p =>
    !search || p.title.includes(search) || p.code.includes(search)
  );

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-100">
      {/* 左侧导航 */}
      <aside className="w-60 shrink-0 bg-slate-900 text-slate-300 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#2F6FE4] text-white flex items-center justify-center"><ShieldCheck className="w-5 h-5" /></span>
            <div>
              <div className="text-sm font-semibold text-white">管理后台</div>
              <div className="text-[10px] text-slate-400">奖惩公示与 OA 协同平台</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {MODULES.map(m => {
            const Icon = m.icon;
            const active = module === m.id;
            return (
              <button key={m.id} onClick={() => { setModule(m.id); setSearch(''); }}
                className={`w-full h-10 px-3 rounded-xl flex items-center gap-3 text-left transition-colors ${active ? 'bg-[#2F6FE4] text-white' : 'hover:bg-slate-800 text-slate-300'}`}>
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-xs font-medium">{m.label}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </button>
            );
          })}
        </nav>
        <div className="px-4 py-4 border-t border-slate-700/60 space-y-2">
          <div className="text-[11px] text-slate-400 truncate">{user?.email || '管理员'}</div>
          <button onClick={onClose} className="w-full px-3 py-2 text-[11px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">退出后台</button>
        </div>
      </aside>

      {/* 右侧内容 */}
      <div className="flex-1 flex flex-col min-w-0">
        {!isAdmin && (
          <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-6 py-2.5 flex items-center justify-between gap-3">
            <div className="text-[11px] text-amber-800 flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>当前为只读预览。要保存改动到云端，需用管理员 Google 账号登录一次。</span>
            </div>
            <button onClick={onSignIn} className="shrink-0 text-[11px] font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
              <LogIn className="w-3.5 h-3.5" /> 管理员登录
            </button>
          </div>
        )}
        <header className="h-16 shrink-0 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div>
            <h1 className="text-sm font-semibold text-slate-900">{MODULES.find(m => m.id === module)?.label}</h1>
            <p className="text-[11px] text-slate-500">{MODULES.find(m => m.id === module)?.desc}</p>
          </div>
          <div className="flex items-center gap-2">
            {(module === 'publicity' || module === 'policy') && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索..."
                  className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 w-48" />
              </div>
            )}
            <span className="text-[11px] px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> 云端已连接
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {module === 'dashboard' && (
            <Dashboard stats={stats} publicityFromDb={publicityFromDb} onNavigate={setModule} records={publicityRecords} />
          )}
          {module === 'publicity' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500">共 {publicityRecords.length} 条公示记录 · 云端{publicityFromDb ? '已连接' : '未连接'}</div>
                <button onClick={() => setEditingPub(newPublicityRecord())} className="px-3.5 py-2 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-xl inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> 新增公示
                </button>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="grid grid-cols-[1fr_auto] gap-2 px-4 py-2.5 bg-slate-50 text-[11px] font-medium text-slate-500 border-b border-slate-200">
                  <span>公示内容</span><span>操作</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {filteredPub.length === 0 && <div className="px-4 py-10 text-center text-xs text-slate-400">无匹配记录</div>}
                  {filteredPub.map(r => (
                    <div key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60">
                      <span className={`w-1.5 h-9 rounded-full shrink-0 ${r.category === 'reward' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-900 truncate">{r.title}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${r.category === 'reward' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{r.category === 'reward' ? '表彰' : '警示'}</span>
                          {!r.isPublished && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">已隐藏</span>}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">{r.recordNo} · {r.month} · {r.employeeName}{r.departmentName ? ` / ${r.departmentName}` : ''} · {r.points > 0 ? '+' : ''}{r.points}分 · 👍{r.kudosCount}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <IconBtn title="编辑" onClick={() => setEditingPub({ ...r })} icon={Pencil} />
                        <IconBtn title="删除" onClick={() => delPub(r.id)} icon={Trash2} danger />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {module === 'policy' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500">共 {policyDocs.length} 份制度文档</div>
                <button onClick={() => setEditingPol(newPolicyDoc())} className="px-3.5 py-2 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-xl inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> 新增制度
                </button>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="divide-y divide-slate-100">
                  {filteredPol.length === 0 && <div className="px-4 py-10 text-center text-xs text-slate-400">无匹配文档</div>}
                  {filteredPol.map(p => (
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
                        <IconBtn title="编辑" onClick={() => setEditingPol({ ...p })} icon={Pencil} />
                        <IconBtn title="删除" onClick={() => delPol(p.id)} icon={Trash2} danger />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {module === 'oa' && <OaOverview submissions={oaSubmissions} onNotify={notify} />}
          {module === 'people' && <PeopleOverview members={dingtalkMembers} fromDb={directoryFromDb} />}
        </main>
      </div>

      {/* 公示编辑弹窗 */}
      {editingPub && <PublicityEditor rec={editingPub} isNew={!publicityRecords.some(r => r.id === editingPub.id)} onChange={setEditingPub} onSave={savePub} onClose={() => setEditingPub(null)} busy={!!busyAction} />}
      {/* 制度编辑弹窗 */}
      {editingPol && <PolicyEditor doc={editingPol} isNew={!policyDocs.some(p => p.id === editingPol.id)} onChange={setEditingPol} onSave={savePol} onClose={() => setEditingPol(null)} busy={!!busyAction} />}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 bg-slate-900 text-white text-xs rounded-xl shadow-lg inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" />{toast}</div>}
    </div>
  );
};

// ============ 仪表盘 ============
const Dashboard: React.FC<{ stats: any; publicityFromDb: boolean; onNavigate: (m: Module) => void; records: PublicityRecord[] }> = ({ stats, publicityFromDb, onNavigate, records }) => {
  const recent = records.slice(0, 5);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="公示记录" value={stats.pubTotal} sub={`表彰 ${stats.pubReward} · 警示 ${stats.pubPunish}`} icon={Award} tone="emerald" />
        <StatCard label="累计点赞致敬" value={stats.pubKudos} sub="全员互动总数" icon={TrendingUp} tone="brand" />
        <StatCard label="制度文档" value={stats.polTotal} sub={`已发布 ${stats.polPublished}`} icon={BookOpen} tone="amber" />
        <StatCard label="OA 待办" value={stats.oaPending} sub={`已归档 ${stats.oaDone}`} icon={ClipboardCheck} tone="rose" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <SectionHeader icon={BarChart3} title="公示类别分布" tone="emerald" />
          <div className="mt-5 space-y-3">
            <Bar label="正向表彰" value={stats.pubReward} total={stats.pubTotal || 1} color="bg-emerald-500" />
            <Bar label="惩处警示" value={stats.pubPunish} total={stats.pubTotal || 1} color="bg-rose-500" />
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">数据存储状态</span>
            <span className={publicityFromDb ? 'text-emerald-700' : 'text-amber-700'}>{publicityFromDb ? '● 云端 Firestore' : '● 本地种子数据'}</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <SectionHeader icon={Activity} title="快捷入口" tone="brand" />
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {([['publicity', '管理公示栏', Award], ['policy', '维护制度规则', BookOpen], ['oa', '处理 OA 审批', ClipboardCheck], ['people', '查看人员档案', Users]] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => onNavigate(id)} className="p-3 text-left rounded-xl border border-slate-200 hover:border-[#2F6FE4]/40 hover:bg-[#EEF5FF]/50 transition-colors">
                <Icon className="w-4 h-4 text-[#1E62D0]" />
                <div className="text-[11px] font-medium text-slate-700 mt-2">{label}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <SectionHeader icon={FileText} title="最近公示记录" tone="brand" />
        <div className="mt-4 divide-y divide-slate-100">
          {recent.map(r => (
            <div key={r.id} className="flex items-center gap-3 py-2.5">
              <span className={`w-1.5 h-6 rounded-full ${r.category === 'reward' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="text-xs text-slate-800 flex-1 truncate">{r.title}</span>
              <span className="text-[11px] text-slate-500">{r.employeeName}</span>
              <span className="text-[11px] text-slate-400">{r.month}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; sub: string; icon: React.ComponentType<{ className?: string }>; tone: 'emerald' | 'brand' | 'amber' | 'rose' }> = ({ label, value, sub, icon: Icon, tone }) => {
  const c = { emerald: 'text-emerald-600 bg-emerald-50', brand: 'text-[#1E62D0] bg-[#EEF5FF]', amber: 'text-amber-600 bg-amber-50', rose: 'text-rose-600 bg-rose-50' }[tone];
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">{label}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${c}`}><Icon className="w-4 h-4" /></span>
      </div>
      <div className="text-2xl font-semibold text-slate-900 mt-2">{value}</div>
      <div className="text-[10px] text-slate-400 mt-1">{sub}</div>
    </div>
  );
};

const Bar: React.FC<{ label: string; value: number; total: number; color: string }> = ({ label, value, total, color }) => (
  <div>
    <div className="flex justify-between text-[11px] mb-1.5"><span className="text-slate-600">{label}</span><span className="font-semibold text-slate-900">{value}</span></div>
    <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full`} style={{ width: `${Math.round(value / total * 100)}%` }} /></div>
  </div>
);

// ============ OA 概览 ============
const OaOverview: React.FC<{ submissions: OaSubmission[]; onNotify: (m: string) => void }> = ({ submissions }) => {
  const groups = useMemo(() => {
    const map: Record<string, number> = {};
    submissions.forEach(s => { map[s.status] = (map[s.status] || 0) + 1; });
    return map;
  }, [submissions]);
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <SectionHeader icon={ClipboardCheck} title="OA 审批单状态分布" tone="brand" />
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(groups).map(([k, v]) => (
            <div key={k} className="p-3 rounded-xl border border-slate-200"><div className="text-[11px] text-slate-500">{k}</div><div className="text-xl font-semibold text-slate-900 mt-1">{v}</div></div>
          ))}
          {submissions.length === 0 && <div className="col-span-4 text-center text-xs text-slate-400 py-6">云端暂无 OA 审批单</div>}
        </div>
      </div>
      <div className="text-xs text-slate-500 bg-[#EEF5FF] border border-[#BFD8FD] rounded-xl px-4 py-3">
        完整的 OA 审批流转操作（二级审批 / 抄送 / 归档 / 驳回）在「平台 → 奖惩提报与OA」页面的管理员控制台中操作。
      </div>
    </div>
  );
};

// ============ 人员概览 ============
const PeopleOverview: React.FC<{ members: DingTalkMember[]; fromDb: boolean }> = ({ members, fromDb }) => (
  <div className="space-y-4">
    <div className="text-xs text-slate-500">共 {members.length} 名人员映射 · {fromDb ? '云端通讯录' : '本地种子数据'}</div>
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
        {members.map(m => (
          <div key={m.dingtalkUserId || m.empNo} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60">
            <span className="w-8 h-8 rounded-full bg-[#EEF5FF] text-[#1E62D0] flex items-center justify-center text-[11px] font-semibold shrink-0">{m.name?.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900">{m.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{m.deptName} · {m.title} · {m.empNo}</div>
            </div>
            {m.oaRoleTag && <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{m.oaRoleTag}</span>}
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ============ 公示编辑器 ============
const PublicityEditor: React.FC<{ rec: PublicityRecord; isNew: boolean; onChange: (r: PublicityRecord) => void; onSave: (r: PublicityRecord) => void; onClose: () => void; busy: boolean }> = ({ rec, isNew, onChange, onSave, onClose, busy }) => {
  const set = <K extends keyof PublicityRecord>(k: K, v: PublicityRecord[K]) => onChange({ ...rec, [k]: v });
  return <EditorShell title={isNew ? '新增公示记录' : '编辑公示记录'} onClose={onClose} onSave={() => onSave(rec)} busy={busy}>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="记录编号" value={rec.recordNo} onChange={v => set('recordNo', v)} />
      <Field label="月份" value={rec.month} onChange={v => set('month', v)} placeholder="2026-12" />
      <SelectField label="类别" value={rec.category} onChange={v => set('category', v as 'reward' | 'punishment')} options={[['reward','正向表彰'],['punishment','惩处警示']]} />
      <SelectField label="等级" value={rec.gradeName} onChange={v => set('gradeName', v)} options={[['表扬','表扬'],['嘉奖','嘉奖'],['记功','记功'],['记大功','记大功'],['警告','警告'],['记过','记过'],['记大过','记大过']]} />
      <Field label="员工姓名" value={rec.employeeName} onChange={v => set('employeeName', v)} />
      <Field label="部门" value={rec.departmentName} onChange={v => set('departmentName', v)} />
      <div className="sm:col-span-2"><Field label="标题" value={rec.title} onChange={v => set('title', v)} /></div>
      <NumField label="积分" value={rec.points} onChange={v => set('points', v)} />
      <div className="sm:col-span-2"><TextArea label="事迹简介" value={rec.summary} onChange={v => set('summary', v)} rows={3} /></div>
      <div className="sm:col-span-2"><TextArea label="宣导亮点 / 复盘教训" value={rec.lessonOrHighlight || ''} onChange={v => set('lessonOrHighlight', v)} rows={2} /></div>
      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={rec.isPublished} onChange={e => set('isPublished', e.target.checked)} className="w-4 h-4 accent-[#1E62D0]" />公开发布（取消勾选则对外隐藏）</label>
    </div>
  </EditorShell>;
};

// ============ 制度编辑器 ============
const PolicyEditor: React.FC<{ doc: PolicyDoc; isNew: boolean; onChange: (d: PolicyDoc) => void; onSave: (d: PolicyDoc) => void; onClose: () => void; busy: boolean }> = ({ doc, isNew, onChange, onSave, onClose, busy }) => {
  const set = <K extends keyof PolicyDoc>(k: K, v: PolicyDoc[K]) => onChange({ ...doc, [k]: v });
  return <EditorShell title={isNew ? '新增制度文档' : '编辑制度文档'} onClose={onClose} onSave={() => onSave(doc)} busy={busy}>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="制度编号" value={doc.code} onChange={v => set('code', v)} />
      <Field label="分类" value={doc.category} onChange={v => set('category', v)} />
      <div className="sm:col-span-2"><Field label="标题" value={doc.title} onChange={v => set('title', v)} /></div>
      <div className="sm:col-span-2"><TextArea label="摘要" value={doc.summary} onChange={v => set('summary', v)} rows={2} /></div>
      <div className="sm:col-span-2"><TextArea label="正文" value={doc.content} onChange={v => set('content', v)} rows={8} /></div>
      <NumField label="排序" value={doc.orderIndex} onChange={v => set('orderIndex', v)} />
      <label className="flex items-center gap-2 text-xs text-slate-700 self-end pb-2"><input type="checkbox" checked={doc.isPublished} onChange={e => set('isPublished', e.target.checked)} className="w-4 h-4 accent-[#1E62D0]" />公开发布</label>
    </div>
  </EditorShell>;
};

const EditorShell: React.FC<{ title: string; onClose: () => void; onSave: () => void; busy: boolean; children: React.ReactNode }> = ({ title, onClose, onSave, busy, children }) => (
  <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
    <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><Pencil className="w-4 h-4 text-[#1E62D0]" />{title}</h2>
        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700" aria-label="关闭"><X className="w-4 h-4" /></button>
      </div>
      <div className="p-6 overflow-y-auto">{children}</div>
      <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100">
        <button onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl">取消</button>
        <button onClick={onSave} disabled={busy} className="px-4 py-2 text-xs font-medium text-white bg-[#1E62D0] hover:bg-[#1a5fbc] rounded-xl inline-flex items-center gap-1.5 disabled:opacity-50"><Save className="w-3.5 h-3.5" />{busy ? '保存中...' : '保存到云端'}</button>
      </div>
    </div>
  </div>
);

// ============ 表单元件 ============
const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; placeholder?: string }> = ({ label, value, onChange, placeholder }) => (
  <div><label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30" /></div>
);
const NumField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => (
  <div><label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label><input type="number" value={value} onChange={e => onChange(Number(e.target.value))} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30" /></div>
);
const TextArea: React.FC<{ label: string; value: string; onChange: (v: string) => void; rows: number }> = ({ label, value, onChange, rows }) => (
  <div><label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label><textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 resize-y" /></div>
);
const SelectField: React.FC<{ label: string; value: string; onChange: (v: string) => void; options: [string, string][] }> = ({ label, value, onChange, options }) => (
  <div><label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label><select value={value} onChange={e => onChange(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2F6FE4]/30 bg-white">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
);
const IconBtn: React.FC<{ title: string; onClick: () => void; icon: React.ComponentType<{ className?: string }>; danger?: boolean }> = ({ title, onClick, icon: Icon, danger }) => (
  <button onClick={onClick} title={title} aria-label={title} className={`p-1.5 rounded-lg border transition-colors ${danger ? 'text-rose-600 border-slate-200 hover:bg-rose-50' : 'text-slate-500 border-slate-200 hover:text-[#1E62D0] hover:bg-[#EEF5FF]'}`}><Icon className="w-3.5 h-3.5" /></button>
);

// ============ 新建空白 ============
const newPublicityRecord = (): PublicityRecord => ({
  id: `pub-${Date.now()}`, recordNo: `HYNN-${Date.now().toString().slice(-6)}`, month: '2026-12',
  category: 'reward', title: '新建公示记录', employeeName: '', departmentName: '', gradeName: '嘉奖',
  points: 5, summary: '', lessonOrHighlight: '', isPublished: true, kudosCount: 0, ackCount: 0, authorUid: '',
});
const newPolicyDoc = (): PolicyDoc => ({
  id: `pol-${Date.now()}`, code: `ZD-${Date.now().toString().slice(-6)}`, title: '新建制度文档',
  category: '奖惩制度', summary: '', content: '', orderIndex: 99, isPublished: true, updatedByUid: '',
});
