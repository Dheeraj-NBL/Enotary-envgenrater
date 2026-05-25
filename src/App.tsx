import { useState, useCallback, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  Database,
  Server,
  HardDrive,
  FileText,
  Check,
  ChevronRight,
  ChevronLeft,
  Copy,
  Download,
  Shield,
  Settings,
  Sparkles,
  Eye,
  EyeOff,
  RotateCcw,
  Package,
  Zap,
} from 'lucide-react';
import { WizardData, defaultData, generateEnvs, GeneratedEnv } from './utils/generator';

const STEPS = [
  { id: 0, title: 'Shared Infrastructure', icon: Database, desc: 'Database, Redis & tokens' },
  { id: 1, title: 'Ports & URLs', icon: Server, desc: 'Service ports & gateway config' },
  { id: 2, title: 'Storage & Notifications', icon: HardDrive, desc: 'MinIO, SMTP & SMS' },
  { id: 3, title: 'Logging & Misc', icon: Settings, desc: 'Loki, features & PDF' },
  { id: 4, title: 'Generated Output', icon: FileText, desc: 'Review & export .env files' },
];

const SERVICE_COLORS: Record<string, string> = {
  gateway: 'bg-emerald-500',
  auth: 'bg-amber-500',
  notary: 'bg-sky-500',
  slot: 'bg-violet-500',
  notification: 'bg-rose-500',
  template: 'bg-teal-500',
};

function cn(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

function InputField({
  label,
  value,
  onChange,
  hint,
  required,
  type = 'text',
  id,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  required?: boolean;
  type?: string;
  id: string;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-text-secondary flex items-center gap-1">
        {label}
        {required && <span className="text-danger">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-[14px] rounded-md border border-border-secondary bg-bg-input text-text-primary px-3 py-2 pr-10 transition-colors"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-secondary transition-colors"
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
      {hint && <span className="text-[11px] text-text-tertiary">{hint}</span>}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  id,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-text-secondary">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-[14px] rounded-md border border-border-secondary bg-bg-input text-text-primary px-3 py-2 transition-colors appearance-none cursor-pointer"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7285' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border border-border-tertiary rounded-md bg-bg-secondary hover:bg-bg-hover transition-colors cursor-pointer"
      onClick={() => onChange(!checked)}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] text-text-primary">{label}</span>
        {description && <span className="text-[11px] text-text-tertiary">{description}</span>}
      </div>
      <div className={cn('toggle-switch', checked && 'checked')} />
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold text-text-tertiary uppercase tracking-wider mt-6 mb-2.5 first:mt-0">
      {children}
    </div>
  );
}

function StepOverview({ data, update }: { data: WizardData; update: (k: keyof WizardData, v: string | boolean) => void }) {
  return (
    <div className="animate-fade-in-up">
      <SectionLabel>Database</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="db_host" label="DB Host / IP" value={data.db_host} onChange={(v) => update('db_host', v)} required hint="PostgreSQL server IP" />
        <InputField id="db_port" label="DB Port" value={data.db_port} onChange={(v) => update('db_port', v)} />
        <InputField id="db_name" label="DB Name" value={data.db_name} onChange={(v) => update('db_name', v)} required />
        <InputField id="db_user" label="DB Username" value={data.db_user} onChange={(v) => update('db_user', v)} />
        <InputField id="db_pass" label="DB Password" value={data.db_pass} onChange={(v) => update('db_pass', v)} required type="password" />
        <InputField id="jwt_secret" label="JWT Secret" value={data.jwt_secret} onChange={(v) => update('jwt_secret', v)} required />
      </div>

      <SectionLabel>Redis</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="redis_host" label="Redis Host" value={data.redis_host} onChange={(v) => update('redis_host', v)} />
        <InputField id="redis_port" label="Redis Port" value={data.redis_port} onChange={(v) => update('redis_port', v)} />
      </div>

      <SectionLabel>Internal Service Token</SectionLabel>
      <div className="grid grid-cols-1 gap-3">
        <InputField id="int_token" label="INTERNAL_SERVICE_TOKEN" value={data.int_token} onChange={(v) => update('int_token', v)} required hint="Shared across all services — used for inter-service auth" />
      </div>
    </div>
  );
}

function StepPorts({ data, update }: { data: WizardData; update: (k: keyof WizardData, v: string | boolean) => void }) {
  return (
    <div className="animate-fade-in-up">
      <SectionLabel>Gateway</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="gw_port" label="Gateway HTTP port" value={data.gw_port} onChange={(v) => update('gw_port', v)} />
        <InputField id="gw_https" label="Gateway HTTPS port" value={data.gw_https} onChange={(v) => update('gw_https', v)} />
        <InputField id="gw_user" label="Gateway username" value={data.gw_user} onChange={(v) => update('gw_user', v)} />
        <InputField id="gw_pass" label="Gateway password" value={data.gw_pass} onChange={(v) => update('gw_pass', v)} type="password" />
      </div>

      <SectionLabel>Microservice Ports</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="auth_port" label="Auth service port" value={data.auth_port} onChange={(v) => update('auth_port', v)} />
        <InputField id="notary_port" label="Notary/Request service port" value={data.notary_port} onChange={(v) => update('notary_port', v)} />
        <InputField id="slot_port" label="Slot service port" value={data.slot_port} onChange={(v) => update('slot_port', v)} />
        <InputField id="notif_port" label="Notification service port" value={data.notif_port} onChange={(v) => update('notif_port', v)} />
        <InputField id="tmpl_port" label="Template service port" value={data.tmpl_port} onChange={(v) => update('tmpl_port', v)} />
      </div>

      <SectionLabel>Server Base URL</SectionLabel>
      <div className="grid grid-cols-1 gap-3">
        <InputField id="base_url" label="Base URL" value={data.base_url} onChange={(v) => update('base_url', v)} hint="Used by notary service for meeting link generation" />
      </div>
    </div>
  );
}

function StepStorage({ data, update }: { data: WizardData; update: (k: keyof WizardData, v: string | boolean) => void }) {
  return (
    <div className="animate-fade-in-up">
      <SectionLabel>MinIO</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="minio_host" label="MinIO endpoint" value={data.minio_host} onChange={(v) => update('minio_host', v)} />
        <InputField id="minio_port" label="MinIO port" value={data.minio_port} onChange={(v) => update('minio_port', v)} />
        <InputField id="minio_ak" label="Access key" value={data.minio_ak} onChange={(v) => update('minio_ak', v)} />
        <InputField id="minio_sk" label="Secret key" value={data.minio_sk} onChange={(v) => update('minio_sk', v)} type="password" />
      </div>

      <SectionLabel>SMTP (Notification Service)</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="smtp_host" label="SMTP host" value={data.smtp_host} onChange={(v) => update('smtp_host', v)} />
        <InputField id="smtp_port" label="SMTP port" value={data.smtp_port} onChange={(v) => update('smtp_port', v)} />
        <InputField id="smtp_user" label="SMTP user" value={data.smtp_user} onChange={(v) => update('smtp_user', v)} />
        <InputField id="smtp_pass" label="SMTP password" value={data.smtp_pass} onChange={(v) => update('smtp_pass', v)} type="password" />
        <InputField id="smtp_from" label="From email" value={data.smtp_from} onChange={(v) => update('smtp_from', v)} />
      </div>

      <SectionLabel>SMS (Bhash)</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="bhash_user" label="Bhash user" value={data.bhash_user} onChange={(v) => update('bhash_user', v)} />
        <InputField id="bhash_pass" label="Bhash password" value={data.bhash_pass} onChange={(v) => update('bhash_pass', v)} type="password" />
      </div>
    </div>
  );
}

function StepLogging({ data, update }: { data: WizardData; update: (k: keyof WizardData, v: string | boolean) => void }) {
  return (
    <div className="animate-fade-in-up">
      <SectionLabel>Loki / Grafana Logging</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="loki_host" label="Loki host" value={data.loki_host} onChange={(v) => update('loki_host', v)} />
        <InputField id="loki_inst" label="Loki instance" value={data.loki_inst} onChange={(v) => update('loki_inst', v)} />
        <SelectField id="node_env" label="NODE_ENV" value={data.node_env} onChange={(v) => update('node_env', v)} options={['development', 'production', 'test']} />
        <InputField id="app_id" label="App ID" value={data.app_id} onChange={(v) => update('app_id', v)} />
      </div>

      <SectionLabel>Features</SectionLabel>
      <ToggleRow label="Enable Loki logging" checked={data.en_loki} onChange={(v) => update('en_loki', v)} description="Send logs to Grafana Loki instance" />
      <ToggleRow label="Enable encryption (gateway)" checked={data.en_enc} onChange={(v) => update('en_enc', v)} description="Enable payload encryption at API gateway" />
      <ToggleRow label="Enable MinIO (required)" checked={data.en_minio} onChange={(v) => update('en_minio', v)} description="Object storage for documents and files" />

      <SectionLabel>PDF / Gotenberg</SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField id="gotenberg" label="Gotenberg URL" value={data.gotenberg} onChange={(v) => update('gotenberg', v)} />
        <InputField id="dotnet_url" label=".NET PDF base URL" value={data.dotnet_url} onChange={(v) => update('dotnet_url', v)} />
      </div>
    </div>
  );
}

function StepOutput({
  data,
  onReset,
}: {
  data: WizardData;
  onReset: () => void;
}) {
  const [generated, setGenerated] = useState<GeneratedEnv[]>([]);
  const [activeSvc, setActiveSvc] = useState<string>('gateway');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    setGenerated(generateEnvs(data));
  }, [data]);

  const activeEnv = generated.find((g) => g.key === activeSvc);

  const copyEnv = useCallback(async () => {
    if (!activeEnv) return;
    await navigator.clipboard.writeText(activeEnv.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [activeEnv]);

  const exportAll = useCallback(async () => {
    setExporting(true);
    const zip = new JSZip();
    generated.forEach((env) => {
      zip.file(`${env.folderName}/.env`, env.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `enotary-microservices-env-${new Date().toISOString().slice(0, 10)}.zip`);
    setExporting(false);
    setExportDone(true);
    setTimeout(() => setExportDone(false), 2500);
  }, [generated]);

  return (
    <div className="animate-fade-in-up">
      {/* Service tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {generated.map((env) => (
          <button
            key={env.key}
            onClick={() => setActiveSvc(env.key)}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 rounded-md text-[12px] font-medium border transition-all duration-200',
              activeSvc === env.key
                ? 'bg-bg-primary border-accent text-accent shadow-sm'
                : 'bg-transparent border-border-tertiary text-text-tertiary hover:text-text-secondary hover:border-border-secondary'
            )}
          >
            <span className={cn('w-2 h-2 rounded-full', SERVICE_COLORS[env.key])} />
            {env.label}
          </button>
        ))}
      </div>

      {/* Output area */}
      <div className="bg-bg-secondary border border-border-tertiary rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-tertiary bg-bg-tertiary/50">
          <div className="flex items-center gap-2.5">
            <FileText size={15} className="text-text-tertiary" />
            <span className="text-[13px] font-medium text-text-primary">
              {activeEnv?.label}.env
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-bg-info text-text-info font-medium">
              {activeEnv?.content.split('\n').length} lines
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={copyEnv}
              className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md border border-border-tertiary hover:bg-bg-hover transition-colors text-text-secondary"
            >
              {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
        <pre
          ref={preRef}
          className="p-4 text-[11.5px] font-mono text-text-secondary leading-relaxed max-h-[380px] overflow-y-auto"
        >
          {activeEnv?.content || ''}
        </pre>
      </div>

      {/* Export all */}
      <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-lg border border-border-tertiary bg-bg-secondary/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
            <Package size={18} className="text-accent" />
          </div>
          <div>
            <div className="text-[13px] font-medium text-text-primary">Export all .env files</div>
            <div className="text-[11px] text-text-tertiary">
              Download a ZIP with all 6 service .env files in their respective folders
            </div>
          </div>
        </div>
        <button
          onClick={exportAll}
          disabled={exporting}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 rounded-md text-[13px] font-medium transition-all duration-200',
            exportDone
              ? 'bg-success text-white'
              : 'bg-accent hover:bg-accent-hover text-white shadow-sm hover:shadow-md'
          )}
        >
          {exporting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Creating...
            </>
          ) : exportDone ? (
            <>
              <Check size={15} />
              Downloaded!
            </>
          ) : (
            <>
              <Download size={15} />
              Export All as ZIP
            </>
          )}
        </button>
      </div>

      {/* Service overview cards */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {generated.map((env) => (
          <div
            key={env.key}
            onClick={() => setActiveSvc(env.key)}
            className={cn(
              'p-3.5 rounded-lg border cursor-pointer transition-all duration-200 card-hover',
              activeSvc === env.key
                ? 'border-accent/40 bg-accent/5'
                : 'border-border-tertiary bg-bg-secondary hover:border-border-secondary'
            )}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <span className={cn('w-2.5 h-2.5 rounded-full', SERVICE_COLORS[env.key])} />
              <span className="text-[12px] font-semibold text-text-primary">{env.label}</span>
            </div>
            <div className="text-[11px] text-text-tertiary">
              {env.content.split('\n').length} lines · {env.content.length.toLocaleString()} chars
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={onReset}
          className="flex items-center gap-2 text-[13px] text-text-tertiary hover:text-text-secondary transition-colors"
        >
          <RotateCcw size={14} />
          Start over
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>({ ...defaultData });

  const update = useCallback((key: keyof WizardData, value: string | boolean) => {
    setData((prev) => ({ ...prev, [key]: value }));
  }, []);

  const go = useCallback(
    (n: number) => {
      setStep(n);
    },
    [step]
  );

  const progress = ((step + 1) / STEPS.length) * 100;

  const StepIcon = STEPS[step].icon;

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="border-b border-border-primary bg-bg-secondary/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
              <Sparkles size={18} className="text-accent" />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold text-text-primary leading-tight">
                eNotary Microservice
              </h1>
              <p className="text-[11px] text-text-tertiary">.env Setup Wizard</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-text-tertiary">
            <span className="px-2 py-1 rounded-md bg-bg-tertiary border border-border-tertiary">
              Step {step + 1} of {STEPS.length}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex gap-1.5 mb-3">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                onClick={() => i <= step && go(i)}
                disabled={i > step}
                className={cn(
                  'flex-1 h-1.5 rounded-full transition-all duration-500',
                  i < step ? 'bg-success' : i === step ? 'bg-accent' : 'bg-border-tertiary'
                )}
              />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-accent/10 flex items-center justify-center">
                <StepIcon size={15} className="text-accent" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-text-primary">{STEPS[step].title}</h2>
                <p className="text-[12px] text-text-tertiary">{STEPS[step].desc}</p>
              </div>
            </div>
            <div className="hidden sm:block text-[11px] text-text-tertiary">
              {Math.round(progress)}% complete
            </div>
          </div>
        </div>

        {/* Wizard card */}
        <div className="bg-bg-card border border-border-primary rounded-xl p-5 sm:p-6 shadow-sm">
          {/* Step content */}
          <div className="min-h-[320px]">
            {step === 0 && <StepOverview data={data} update={update} />}
            {step === 1 && <StepPorts data={data} update={update} />}
            {step === 2 && <StepStorage data={data} update={update} />}
            {step === 3 && <StepLogging data={data} update={update} />}
            {step === 4 && <StepOutput data={data} onReset={() => { setStep(0); setData({ ...defaultData }); }} />}
          </div>

          {/* Actions */}
          {step < 4 && (
            <div className="flex items-center justify-between mt-8 pt-5 border-t border-border-tertiary">
              <button
                onClick={() => go(step - 1)}
                disabled={step === 0}
                className={cn(
                  'flex items-center gap-1.5 text-[13px] px-4 py-2 rounded-md border transition-all duration-200',
                  step === 0
                    ? 'border-border-tertiary text-text-tertiary cursor-not-allowed opacity-50'
                    : 'border-border-secondary text-text-secondary hover:bg-bg-hover hover:border-border-primary'
                )}
              >
                <ChevronLeft size={15} />
                Back
              </button>

              <div className="flex items-center gap-2">
                {step === 3 && (
                  <button
                    onClick={() => { go(4); }}
                    className="flex items-center gap-2 text-[13px] px-5 py-2 rounded-md bg-accent hover:bg-accent-hover text-white font-medium transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    <Zap size={14} />
                    Generate .env Files
                    <ChevronRight size={15} />
                  </button>
                )}
                {step < 3 && (
                  <button
                    onClick={() => go(step + 1)}
                    className="flex items-center gap-1.5 text-[13px] px-5 py-2 rounded-md bg-accent hover:bg-accent-hover text-white font-medium transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    Next
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Step indicators */}
        <div className="mt-6 flex items-center justify-center gap-1">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => i <= step && go(i)}
              disabled={i > step}
              className={cn(
                'group relative flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg transition-all duration-200',
                i === step ? 'bg-bg-secondary' : 'hover:bg-bg-secondary/50',
                i > step && 'opacity-40 cursor-not-allowed'
              )}
            >
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold transition-all duration-300',
                  i < step
                    ? 'bg-success text-white'
                    : i === step
                    ? 'bg-accent text-white shadow-md animate-pulse-glow'
                    : 'bg-bg-tertiary text-text-tertiary border border-border-tertiary'
                )}
              >
                {i < step ? <Check size={13} /> : i + 1}
              </div>
              <span
                className={cn(
                  'text-[10px] font-medium transition-colors hidden sm:block',
                  i === step ? 'text-text-primary' : 'text-text-tertiary'
                )}
              >
                {s.title}
              </span>
            </button>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-primary mt-8 py-5">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between text-[11px] text-text-tertiary">
          <div className="flex items-center gap-1.5">
            <Shield size={12} />
            <span>All values stay in your browser — nothing is sent to any server</span>
          </div>
          <span>eNotary Microservices</span>
        </div>
      </footer>
    </div>
  );
}
