import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/shared/keys';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { useState, useEffect } from 'react';
import {
  Activity as ActivityIcon, AlertCircle, ArrowRight, Bell, Check, CheckCircle2, ChevronDown,
  ExternalLink, FileCheck2, Filter, Inbox, LayoutDashboard, Loader2, LockKeyhole, LogOut, Menu, MoreHorizontal, RefreshCw, ScanSearch,
  Settings as SettingsIcon, ShieldCheck, Trash2, UserRound, X, Zap,
} from 'lucide-react';
import {
  getGetAccountQueryKey, getGetSettingsQueryKey, getListActivityQueryKey, getListNotificationsQueryKey,
  getListRepostsQueryKey, useBulkRemoveReposts, useGetAccount, useGetSettings, useListActivity,
  useListNotifications, useListReposts, useScanAccount, useUpdateSettings,
} from '@workspace/api-client-react';
import type { Repost } from '@workspace/api-client-react';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

const appearance = {
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#e84362', colorForeground: '#20283d', colorMutedForeground: '#73798b',
    colorBackground: '#fffdf8', colorInput: '#f8f4ec', colorInputForeground: '#20283d',
    colorDanger: '#cb4436', colorNeutral: '#e1dbcf', fontFamily: 'DM Sans',
    borderRadius: '0.8rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fffdf8] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#e1dbcf]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#20283d] font-display',
    headerSubtitle: 'text-[#73798b]',
    socialButtonsBlockButtonText: 'text-[#20283d]',
    formFieldLabel: 'text-[#20283d]',
    footerActionLink: 'text-[#e84362]',
    footerActionText: 'text-[#73798b]',
    dividerText: 'text-[#73798b]',
    identityPreviewEditButton: 'text-[#e84362]',
    formFieldSuccessText: 'text-[#27836b]',
    alertText: 'text-[#cb4436]',
    logoBox: 'h-12',
    logoImage: 'h-11 w-11',
    socialButtonsBlockButton: 'bg-[#f8f4ec] border-[#e1dbcf]',
    formButtonPrimary: 'bg-[#e84362] hover:bg-[#d93b59]',
    formFieldInput: 'bg-[#f8f4ec] border-[#e1dbcf]',
    footerAction: 'bg-transparent',
    dividerLine: 'bg-[#e1dbcf]',
    alert: 'bg-[#fff0ed] border-[#f2c7c1]',
    otpCodeFieldInput: 'bg-[#f8f4ec] border-[#e1dbcf]',
    formFieldRow: 'gap-1',
    main: 'gap-5',
  },
};

function Logo({ compact = false }: { compact?: boolean }) {
  return <Link href="/" className="flex items-center gap-3" data-testid="link-logo">
    <img src={`${basePath}/logo.svg`} alt="Loopmark" className="h-9 w-9" data-testid="img-logo" />
    {!compact && <span className="font-display text-lg font-bold tracking-tight">loopmark<span className="text-primary">.</span></span>}
  </Link>;
}

function PublicHome() {
  return <main className="texture min-h-[100dvh] overflow-hidden bg-background paper-grid">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
      <Logo />
      <div className="flex items-center gap-3">
        <Link href="/sign-in" className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground" data-testid="link-sign-in">Sign in</Link>
        <Link href="/sign-up" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition hover:-translate-y-0.5" data-testid="link-sign-up">Get started <ArrowRight className="ml-1 inline h-4 w-4" /></Link>
      </div>
    </div>
    <section className="mx-auto grid max-w-7xl items-center gap-16 px-6 pb-20 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-28 lg:pt-20">
      <div className="animate-rise">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3.5 py-2 text-xs font-bold uppercase tracking-[.15em] text-primary">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse-soft" /> Your repost, your say
        </div>
        <h1 className="max-w-3xl font-display text-[clamp(3.4rem,7vw,6.8rem)] font-bold leading-[.94] tracking-[-.065em] text-foreground">
          Clear your feed.<br /><span className="text-primary">Keep your say.</span>
        </h1>
        <p className="mt-8 max-w-lg text-lg leading-8 text-muted-foreground">Loopmark is a focused control center for your TikTok reposts. Find what you shared, decide what stays, and remove the rest with confidence.</p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link href="/sign-up" className="group rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-[0_10px_24px_hsl(347_77%_57%/.22)] transition hover:-translate-y-1" data-testid="button-start-cleanup">Start your cleanup <ArrowRight className="ml-2 inline h-4 w-4 transition group-hover:translate-x-1" /></Link>
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 text-secondary-foreground" /> Private by design</div>
        </div>
      </div>
      <div className="relative animate-rise-delay">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/35 blur-3xl" />
        <div className="relative rotate-[2deg] rounded-[2rem] border border-border bg-card p-3 shadow-[0_24px_70px_hsl(224_27%_17%/.13)]">
          <div className="overflow-hidden rounded-[1.4rem] bg-[#20283d]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 text-white">
              <div><p className="font-display font-bold">Your reposts</p><p className="mt-0.5 text-xs text-white/50">Review before anything changes</p></div>
              <div className="rounded-full bg-white/10 p-2"><ScanSearch className="h-4 w-4" /></div>
            </div>
            <div className="space-y-3 p-4">
              {['A tiny studio tour', 'Sunday cooking ritual', 'Notes from the coast'].map((item, i) => <div key={item} className="flex items-center gap-3 rounded-xl bg-white/8 p-3">
                <div className={`h-12 w-12 shrink-0 rounded-lg ${['bg-[#ef7185]', 'bg-[#71aeb4]', 'bg-[#e2b64b]'][i]} flex items-end justify-end p-1`}><span className="rounded bg-black/20 px-1 text-[8px] text-white">0:{24 + i * 9}</span></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{item}</p><p className="mt-1 text-xs text-white/45">@creator_{i + 4}</p></div>
                <div className="h-5 w-5 rounded border border-white/25" />
              </div>)}
            </div>
            <div className="m-4 mt-1 flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white"><span>3 selected</span><span>Review batch <ArrowRight className="ml-1 inline h-4 w-4" /></span></div>
          </div>
        </div>
        <div className="absolute -bottom-8 -left-8 rounded-2xl border border-border bg-card px-4 py-3 shadow-lg">
          <div className="flex items-center gap-2 text-sm font-bold"><CheckCircle2 className="h-4 w-4 text-[#27836b]" /> All changes auditable</div>
        </div>
      </div>
    </section>
    <section className="border-y border-border bg-card/50">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-9 lg:grid-cols-3 lg:px-10">
        {[
          ['01', 'Scan once', 'See the complete repost history your account can access.'],
          ['02', 'Review calmly', 'Select a batch with the context you need, never a surprise.'],
          ['03', 'Remove with proof', 'Confirm the cleanup and keep a clear activity trail.'],
        ].map(([n, title, body]) => <div key={n} className="flex gap-4"><span className="font-mono text-xs font-bold text-primary">{n}</span><div><h2 className="font-display font-bold">{title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p></div></div>)}
      </div>
    </section>
    <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-9 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-10"><Logo compact /><span>Built for the moments you want your feed to feel like yours.</span></footer>
  </main>;
}

function Skeleton({ className = '' }: { className?: string }) { return <div className={`animate-pulse rounded-lg bg-muted ${className}`} />; }
function LoadingPanel() { return <div className="space-y-4"><Skeleton className="h-40 w-full" /><div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-56" /><Skeleton className="h-56" /></div></div>; }
function EmptyState({ icon: Icon, title, body }: { icon: typeof Inbox; title: string; body: string }) { return <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center"><div className="mb-4 rounded-2xl bg-secondary p-3 text-secondary-foreground"><Icon className="h-6 w-6" /></div><h3 className="font-display text-lg font-bold">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{body}</p></div>; }
function ErrorState({ onRetry }: { onRetry: () => void }) { return <div className="flex items-center justify-between rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm"><div className="flex items-center gap-3"><AlertCircle className="h-5 w-5 text-destructive" /><span>We couldn't load this just now.</span></div><button onClick={onRetry} className="rounded-full border border-border bg-card px-4 py-2 font-semibold" data-testid="button-retry">Try again</button></div>; }

function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useUser();
  const { signOut } = useClerk();
  const nav = [{ href: '/dashboard', label: 'Overview', icon: LayoutDashboard }, { href: '/activity', label: 'Activity', icon: ActivityIcon }, { href: '/settings', label: 'Settings', icon: SettingsIcon }];
  return <div className="texture min-h-[100dvh] bg-background">
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col bg-sidebar px-5 py-6 text-sidebar-foreground transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between"><Logo /><button className="rounded-lg p-2 lg:hidden" onClick={() => setMobileOpen(false)} data-testid="button-close-menu"><X className="h-5 w-5" /></button></div>
      <div className="mt-12 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-sidebar-foreground/40">Workspace</div>
      <nav className="mt-3 space-y-1">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${location === href ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'}`} data-testid={`link-nav-${label.toLowerCase()}`}><Icon className="h-[18px] w-[18px]" />{label}{label === 'Activity' && <span className="ml-auto h-2 w-2 rounded-full bg-accent" />}</Link>)}</nav>
      <div className="mt-auto">
        <div className="mb-5 rounded-2xl border border-sidebar-border bg-sidebar-accent/50 p-4"><div className="mb-3 flex items-center gap-2 text-xs font-semibold text-sidebar-foreground/70"><LockKeyhole className="h-3.5 w-3.5" /> Private workspace</div><p className="text-xs leading-5 text-sidebar-foreground/50">Your cleanup choices stay yours. We only act after you confirm.</p></div>
        <button onClick={() => signOut({ redirectUrl: basePath || '/' })} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-sidebar-foreground" data-testid="button-sign-out"><LogOut className="h-[18px] w-[18px]" /> Sign out</button>
      </div>
    </aside>
    {mobileOpen && <button className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation" data-testid="button-overlay" />}
    <div className="lg:pl-[252px]"><header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-border bg-background/85 px-5 backdrop-blur-md sm:px-8"><button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 lg:hidden" data-testid="button-open-menu"><Menu className="h-5 w-5" /></button><div className="hidden text-sm text-muted-foreground lg:block">Personal control center <span className="mx-2 text-border">/</span> <span className="font-semibold text-foreground">{location === '/dashboard' ? 'Overview' : location.slice(1).replace('-', ' ')}</span></div><div className="ml-auto flex items-center gap-4"><Link href="/activity" className="relative rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" data-testid="link-notifications"><Bell className="h-5 w-5" /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" /></Link><div className="flex items-center gap-2 border-l border-border pl-4"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">{(user?.firstName?.[0] || user?.username?.[0] || 'L').toUpperCase()}</div><span className="hidden text-sm font-semibold sm:block">{user?.firstName || 'Your workspace'}</span><ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" /></div></div></header><main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">{children}</main></div>
  </div>;
}

function AccountCard({ account, onConnect }: { account: any; onConnect: () => void }) {
  return <div className="rounded-2xl border border-border bg-card p-5 shadow-sm"><div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-foreground text-lg font-bold text-background">{account?.avatarUrl ? <img src={account.avatarUrl} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-5 w-5" />}<span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-[#27836b]" /></div><div><p className="font-display font-bold">{account?.displayName || 'TikTok account'}</p><p className="text-sm text-muted-foreground">{account?.handle ? `@${account.handle.replace('@', '')}` : 'Not connected'}</p></div></div><span className="rounded-full bg-[#27836b]/10 px-2.5 py-1 text-[11px] font-bold text-[#27836b]">{account?.connected ? 'Connected' : 'Needs connection'}</span></div><div className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground"><div className="flex items-center justify-between"><span>{account?.connectionNote || 'Connect your account to begin.'}</span>{!account?.connected && <button onClick={onConnect} className="font-bold text-primary hover:underline" data-testid="button-connect-account">Connect <ArrowRight className="ml-1 inline h-3 w-3" /></button>}</div></div></div>;
}

function ScanCard({ account, onScan, scanning, lastResult }: { account: any; onScan: () => void; scanning: boolean; lastResult: any }) {
  return <div className="relative overflow-hidden rounded-2xl bg-foreground p-6 text-background shadow-md"><div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[30px] border-primary/15" /><div className="absolute -bottom-24 right-20 h-52 w-52 rounded-full border-[18px] border-accent/15" /><div className="relative"><div className="flex items-start justify-between"><div><div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-background/50"><ScanSearch className="h-4 w-4 text-accent" /> Account scan</div><h2 className="font-display text-2xl font-bold">Know what you shared.</h2><p className="mt-2 max-w-md text-sm leading-6 text-background/60">{lastResult ? `${lastResult.found} reposts found in the latest scan.` : account?.lastScanAt ? `Last scanned ${new Date(account.lastScanAt).toLocaleDateString()}.` : 'Run your first scan to build a reviewable list.'}</p></div><div className="hidden rounded-xl bg-white/10 p-3 sm:block"><Zap className="h-5 w-5 text-accent" /></div></div><button onClick={onScan} disabled={scanning || !account?.connected} className="mt-6 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60" data-testid="button-scan-account">{scanning ? <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Scanning account...</> : <><RefreshCw className="mr-2 inline h-4 w-4" />Scan for reposts</>}</button>{!account?.connected && <p className="mt-3 text-xs text-background/45">Connect your TikTok account to scan.</p>}</div></div>;
}

function RepostRow({ repost, selected, onToggle }: { repost: Repost; selected: boolean; onToggle: () => void }) {
  return <div className={`group flex items-center gap-3 rounded-xl border p-3 transition ${selected ? 'border-primary/45 bg-primary/5' : 'border-border bg-card hover:border-primary/25'}`} data-testid={`row-repost-${repost.id}`}><button onClick={onToggle} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${selected ? 'border-primary bg-primary text-white' : 'border-border bg-background'}`} aria-label={`Select ${repost.title}`} data-testid={`button-select-repost-${repost.id}`}>{selected && <Check className="h-3.5 w-3.5" />}</button><div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-secondary">{repost.thumbnailUrl ? <img src={repost.thumbnailUrl} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-end justify-center bg-gradient-to-b from-secondary to-primary/40 pb-1 text-[8px] text-secondary-foreground">video</div>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{repost.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{repost.creator} · @{repost.creatorHandle.replace('@', '')}</p></div><div className="hidden max-w-[170px] text-right text-xs text-muted-foreground md:block">{repost.reason}</div><div className="hidden text-right text-xs text-muted-foreground sm:block">{new Date(repost.repostedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div><button className="rounded-lg p-2 text-muted-foreground opacity-0 transition hover:bg-muted group-hover:opacity-100" data-testid={`button-more-repost-${repost.id}`}><MoreHorizontal className="h-4 w-4" /></button></div>;
}

function Dashboard() {
  const queryClient = useQueryClient();
  const accountQuery = useGetAccount();
  const repostQuery = useListReposts({ status: 'pending' }, { query: { queryKey: getListRepostsQueryKey({ status: 'pending' }) } });
  const scanMutation = useScanAccount();
  const removeMutation = useBulkRemoveReposts();
  const [selected, setSelected] = useState<string[]>([]);
  const [scanResult, setScanResult] = useState<any>(null);
  const [showAll, setShowAll] = useState(false);
  const reposts = repostQuery.data || [];
  const visible = showAll ? reposts : reposts.slice(0, 5);
  const scan = () => scanMutation.mutate(undefined, { onSuccess: (result) => { setScanResult(result); queryClient.invalidateQueries({ queryKey: getListRepostsQueryKey({ status: 'pending' }) }); queryClient.invalidateQueries({ queryKey: getGetAccountQueryKey() }); } });
  const remove = () => { if (!selected.length) return; removeMutation.mutate({ data: { repostIds: selected } }, { onSuccess: () => { setSelected([]); queryClient.invalidateQueries({ queryKey: getListRepostsQueryKey({ status: 'pending' }) }); queryClient.invalidateQueries({ queryKey: getListActivityQueryKey() }); } }); };
  return <Shell><div className="animate-rise"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-primary">Good to see you.</p><h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">Your account, in order.</h1><p className="mt-2 text-sm text-muted-foreground">Review your repost history and keep only what still feels like you.</p></div><div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-2 w-2 rounded-full bg-[#27836b]" /> Changes require your approval</div></div>
    <div className="mt-8 grid gap-5 xl:grid-cols-[1.28fr_.72fr]"><ScanCard account={accountQuery.data} onScan={scan} scanning={scanMutation.isPending} lastResult={scanResult} /><AccountCard account={accountQuery.data} onConnect={() => window.open('https://www.tiktok.com/login', '_blank', 'noopener,noreferrer')} /></div>
    {scanResult && <div className={`mt-5 flex items-center justify-between rounded-xl border p-4 text-sm ${scanResult.apiAvailable ? 'border-[#27836b]/25 bg-[#27836b]/7' : 'border-accent/50 bg-accent/15'}`}><div className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5 text-[#27836b]" /><div><p className="font-bold">{scanResult.apiAvailable ? 'Scan complete' : 'Scan partially available'}</p><p className="text-xs text-muted-foreground">{scanResult.note}</p></div></div><button onClick={() => setScanResult(null)} className="rounded-full p-1 text-muted-foreground hover:bg-muted" data-testid="button-dismiss-scan"><X className="h-4 w-4" /></button></div>}
    <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><div className="flex items-center gap-2"><h2 className="font-display text-xl font-bold">Review queue</h2><span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{reposts.length}</span></div><p className="mt-1 text-sm text-muted-foreground">Nothing leaves until you choose it.</p></div><button className="hidden items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-bold text-muted-foreground transition hover:border-primary/40 hover:text-primary sm:flex" data-testid="button-filter-reposts"><Filter className="h-3.5 w-3.5" /> Filter <ChevronDown className="h-3.5 w-3.5" /></button></div>
      {repostQuery.isLoading ? <LoadingPanel /> : repostQuery.isError ? <ErrorState onRetry={() => repostQuery.refetch()} /> : reposts.length === 0 ? <EmptyState icon={FileCheck2} title="Your queue is clear" body="Run a scan when you want to check for new reposts. Your account history will stay untouched until you approve a cleanup." /> : <><div className="space-y-2">{visible.map((repost) => <RepostRow key={repost.id} repost={repost} selected={selected.includes(repost.id)} onToggle={() => setSelected((s) => s.includes(repost.id) ? s.filter((id) => id !== repost.id) : [...s, repost.id])} />)}</div><div className="mt-4 flex items-center justify-between">{reposts.length > 5 ? <button onClick={() => setShowAll(!showAll)} className="text-sm font-bold text-primary" data-testid="button-toggle-reposts">{showAll ? 'Show less' : `View all ${reposts.length} reposts`}</button> : <span />}{selected.length > 0 && <button onClick={remove} disabled={removeMutation.isPending} className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 disabled:opacity-60" data-testid="button-remove-selected">{removeMutation.isPending ? <Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 inline h-4 w-4" />}Remove {selected.length} selected</button>}</div></>}</section>
  </div></Shell>;
}

function ActivityPage() {
  const activity = useListActivity();
  const notifications = useListNotifications();
  const [tab, setTab] = useState<'activity' | 'notifications'>('activity');
  const items = tab === 'activity' ? activity.data : notifications.data;
  return <Shell><div className="animate-rise"><p className="text-sm font-semibold text-primary">Your trail</p><h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">Activity & notifications</h1><p className="mt-2 text-sm text-muted-foreground">A quiet record of every scan and cleanup decision.</p><div className="mt-8 flex gap-1 rounded-xl bg-muted p-1 sm:w-fit"><button onClick={() => setTab('activity')} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === 'activity' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`} data-testid="button-tab-activity"><ActivityIcon className="mr-2 inline h-4 w-4" /> Activity</button><button onClick={() => setTab('notifications')} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === 'notifications' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`} data-testid="button-tab-notifications"><Bell className="mr-2 inline h-4 w-4" /> Notifications</button></div><div className="mt-6 max-w-3xl">{(tab === 'activity' ? activity.isLoading : notifications.isLoading) ? <LoadingPanel /> : (tab === 'activity' ? activity.isError : notifications.isError) ? <ErrorState onRetry={() => tab === 'activity' ? activity.refetch() : notifications.refetch()} /> : !items?.length ? <EmptyState icon={Inbox} title={tab === 'activity' ? 'No activity yet' : 'You are all caught up'} body={tab === 'activity' ? 'Your scans and cleanup decisions will appear here.' : 'New scan results and account notes will show up here.'} /> : <div className="space-y-3">{items.map((item: any) => tab === 'activity' ? <div key={item.id} className="flex gap-4 rounded-2xl border border-border bg-card p-5" data-testid={`card-activity-${item.id}`}><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><ActivityIcon className="h-4 w-4" /></div><div className="flex-1"><div className="flex flex-col justify-between gap-1 sm:flex-row"><h3 className="font-bold">{item.title}</h3><span className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</span></div><p className="mt-1 text-sm leading-6 text-muted-foreground">{item.detail}</p></div></div> : <div key={item.id} className={`rounded-2xl border p-5 ${item.read ? 'border-border bg-card' : 'border-primary/20 bg-primary/5'}`} data-testid={`card-notification-${item.id}`}><div className="flex gap-4"><div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone === 'success' ? 'bg-[#27836b]/10 text-[#27836b]' : item.tone === 'warning' ? 'bg-accent/30 text-foreground' : 'bg-secondary text-secondary-foreground'}`}><Bell className="h-4 w-4" /></div><div className="flex-1"><div className="flex justify-between gap-2"><h3 className="font-bold">{item.title}</h3>{!item.read && <span className="h-2 w-2 rounded-full bg-primary" />}</div><p className="mt-1 text-sm leading-6 text-muted-foreground">{item.body}</p><p className="mt-3 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p></div></div></div>)}</div>}</div></div></Shell>;
}

function SettingsPage() {
  const settingsQuery = useGetSettings();
  const update = useUpdateSettings();
  const queryClient = useQueryClient();
  const [local, setLocal] = useState<any>(null);
  useEffect(() => { if (settingsQuery.data && !local) setLocal(settingsQuery.data); }, [settingsQuery.data, local]);
  const value = local || settingsQuery.data;
  const save = (patch: any) => { const next = { ...value, ...patch }; setLocal(next); update.mutate({ data: patch }, { onSuccess: (saved) => { setLocal(saved); queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() }); } }); };
  if (settingsQuery.isLoading) return <Shell><LoadingPanel /></Shell>;
  if (settingsQuery.isError) return <Shell><ErrorState onRetry={() => settingsQuery.refetch()} /></Shell>;
  return <Shell><div className="animate-rise"><p className="text-sm font-semibold text-primary">Keep it yours</p><h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Decide how Loopmark should watch, ask, and remember.</p><div className="mt-8 grid max-w-4xl gap-5 lg:grid-cols-[1fr_.7fr]"><div className="space-y-5"><div className="rounded-2xl border border-border bg-card p-6"><div className="mb-6 flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-2.5 text-primary"><Zap className="h-5 w-5" /></div><div><h2 className="font-display text-lg font-bold">Automation</h2><p className="mt-1 text-sm text-muted-foreground">Set the rhythm that works for you.</p></div></div><SettingSelect label="Scan frequency" value={value?.scanFrequency} options={[['manual', 'Manual — I’ll start scans'], ['daily', 'Daily'], ['weekly', 'Weekly']]} onChange={(v) => save({ scanFrequency: v })} testId="select-scan-frequency" /><SettingSelect label="Approval mode" value={value?.approvalMode} options={[['batch', 'Batch review'], ['per_item', 'One item at a time']]} onChange={(v) => save({ approvalMode: v })} testId="select-approval-mode" /></div><div className="rounded-2xl border border-border bg-card p-6"><div className="mb-6 flex items-start gap-3"><div className="rounded-xl bg-secondary p-2.5 text-secondary-foreground"><Bell className="h-5 w-5" /></div><div><h2 className="font-display text-lg font-bold">Notifications</h2><p className="mt-1 text-sm text-muted-foreground">Only get the updates that matter.</p></div></div><ToggleRow label="Notify me after a scan" detail="Know when new reposts are ready to review." checked={value?.notifyOnScan} onChange={(v) => save({ notifyOnScan: v })} testId="toggle-notify-scan" /><ToggleRow label="Keep an audit log" detail="Save a private record of every confirmed action." checked={value?.keepAuditLog} onChange={(v) => save({ keepAuditLog: v })} testId="toggle-audit-log" /></div></div><div className="space-y-5"><div className="rounded-2xl border border-border bg-foreground p-6 text-background"><ShieldCheck className="h-6 w-6 text-accent" /><h2 className="mt-5 font-display text-xl font-bold">Your decisions stay yours.</h2><p className="mt-2 text-sm leading-6 text-background/60">Loopmark never removes a repost on its own. Every change is a choice you make, and every choice can be reviewed.</p><div className="mt-6 flex items-center gap-2 text-xs font-bold text-background/70"><LockKeyhole className="h-4 w-4" /> Secure account connection</div></div><div className="rounded-2xl border border-border bg-card p-6"><h2 className="font-display font-bold">TikTok connection</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Manage which account Loopmark can review. Reconnect if your session expires.</p><button onClick={() => window.open('https://www.tiktok.com/login', '_blank', 'noopener,noreferrer')} className="mt-5 flex items-center gap-2 text-sm font-bold text-primary" data-testid="button-manage-connection">Manage connection <ExternalLink className="h-4 w-4" /></button></div></div></div></div></Shell>;
}

function SettingSelect({ label, value, options, onChange, testId }: { label: string; value: string; options: string[][]; onChange: (v: string) => void; testId: string }) {
  return <label className="mb-4 block last:mb-0"><span className="mb-2 block text-sm font-bold">{label}</span><div className="relative"><select value={value || ''} onChange={(e) => onChange(e.target.value)} className="w-full appearance-none rounded-xl border border-input bg-background px-4 py-3 text-sm font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" data-testid={testId}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-3.5 h-4 w-4 text-muted-foreground" /></div></label>;
}
function ToggleRow({ label, detail, checked, onChange, testId }: { label: string; detail: string; checked: boolean; onChange: (v: boolean) => void; testId: string }) {
  return <div className="flex items-center justify-between gap-4 border-t border-border py-4 first:border-0 first:pt-0 last:pb-0"><div><p className="text-sm font-bold">{label}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p></div><button onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-primary' : 'bg-muted-foreground/25'}`} role="switch" aria-checked={checked} data-testid={testId}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'left-6' : 'left-1'}`} /></button></div>;
}

function SignedInRedirect() { return <Redirect to="/dashboard" />; }
function SignInPage() { return <div className="texture flex min-h-[100dvh] items-center justify-center bg-background paper-grid px-4 py-10"><div className="absolute left-6 top-6"><Logo /></div><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></div>; }
function SignUpPage() { return <div className="texture flex min-h-[100dvh] items-center justify-center bg-background paper-grid px-4 py-10"><div className="absolute left-6 top-6"><Logo /></div><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></div>; }
function AuthGate({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <div className="min-h-[100dvh] bg-background" />;
  return isSignedIn ? children : fallback;
}
function HomeRoute() { return <AuthGate fallback={<PublicHome />}><SignedInRedirect /></AuthGate>; }
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return <AuthGate fallback={<Redirect to="/" />}>{children}</AuthGate>;
}
function Routes() { return <Switch><Route path="/" component={HomeRoute} /><Route path="/sign-in/*?" component={SignInPage} /><Route path="/sign-up/*?" component={SignUpPage} /><Route path="/dashboard"><ProtectedRoute><Dashboard /></ProtectedRoute></Route><Route path="/activity"><ProtectedRoute><ActivityPage /></ProtectedRoute></Route><Route path="/settings"><ProtectedRoute><SettingsPage /></ProtectedRoute></Route><Route component={NotFound} /></Switch>; }
function App() {
  if (!clerkPubKey) return <PublicHome />;
  return <WouterRouter base={basePath}><ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={appearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} localization={{ signIn: { start: { title: 'Welcome back', subtitle: 'Return to your cleanup workspace' } }, signUp: { start: { title: 'Make your feed yours', subtitle: 'Create your private control center' } } }} routerPush={(to: string) => window.history.pushState({}, '', stripBase(to))} routerReplace={(to: string) => window.history.replaceState({}, '', stripBase(to))}><QueryClientProvider client={queryClient}><Routes /></QueryClientProvider></ClerkProvider></WouterRouter>;
}
export default App;