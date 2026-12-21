import React, { useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  SaasBillingStatusResponse,
  createSharedAsaasPixCharge,
} from '../services/saasBillingService';

interface SaasMonthlyPixNoticeProps {
  status: SaasBillingStatusResponse;
  onStatusChange: (next: SaasBillingStatusResponse) => void;
  onRefreshStatus: () => Promise<SaasBillingStatusResponse | null>;
}

export const SaasMonthlyPixNotice: React.FC<SaasMonthlyPixNoticeProps> = ({
  status,
  onStatusChange,
  onRefreshStatus,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [payerName, setPayerName] = useState(status.asaas?.payerName || 'Salão Michelly');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [mobilePhone, setMobilePhone] = useState('');

  const { cycle, asaas } = status;
  if (!cycle || !cycle.showNotice) return null;

  const isLocked = Boolean(cycle.locked);
  const isGrace = cycle.phase === 'grace_period';
  const amountLabel = status.amountFormatted || asaas?.pendingPayment?.amountFormatted || 'R$ 200,00';
  const pendingPayment = asaas?.pendingPayment || null;
  const safeInvoiceUrl =
    pendingPayment?.invoiceUrl && /^https?:\/\//i.test(pendingPayment.invoiceUrl)
      ? pendingPayment.invoiceUrl
      : '';

  const badgeText = isLocked
    ? 'Acesso bloqueado · Pix pendente'
    : isGrace
      ? cycle.graceDaysRemaining === 1
        ? 'Último dia antes do bloqueio'
        : `Prazo extra: restam ${cycle.graceDaysRemaining} dias`
      : cycle.phase === 'due_today'
        ? 'Vence hoje · Dia 28'
        : 'Fechamento do mês · Vence dia 28';

  const handleCopyPix = async () => {
    if (!pendingPayment?.pixPayload) return;
    try {
      await navigator.clipboard.writeText(pendingPayment.pixPayload);
      setCopiedPix(true);
      setErrorMessage('');
      setTimeout(() => setCopiedPix(false), 2600);
    } catch {
      setErrorMessage('Não foi possível copiar automaticamente. Selecione o código acima e copie manualmente.');
    }
  };

  const handleCheckNow = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setIsChecking(true);
    try {
      const updated = await onRefreshStatus();
      if (updated?.cycle?.paid || (updated?.cycle && !updated.cycle.locked && !updated.cycle.showNotice)) {
        return;
      }
      if (!updated) {
        setErrorMessage(
          'Não foi possível consultar o Asaas neste momento. O painel permanece bloqueado até a confirmação do pagamento. Tente novamente em instantes.'
        );
      } else {
        setInfoMessage(
          'Pagamento ainda aguardando confirmação do Asaas. Se você acabou de fazer o Pix, aguarde alguns segundos e clique novamente.'
        );
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleGeneratePix = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setIsGenerating(true);
    try {
      const result = await createSharedAsaasPixCharge({
        payerName,
        cpfCnpj,
        mobilePhone,
      });
      if ('errorMessage' in result) {
        setErrorMessage(result.errorMessage);
        return;
      }
      onStatusChange(result.data);
      if (result.data.alreadyPaid || result.data.cycle.paid) {
        setInfoMessage(
          'Pagamento já confirmado no Asaas! Liberando o Litoral em Movimento e o Salão Michelly...'
        );
      } else {
        setCpfCnpj('');
        setInfoMessage(
          'QR Code Pix gerado pelo Asaas! Assim que o banco confirmar o pagamento único de R$ 200,00, ambos os sites (Litoral em Movimento e Salão Michelly) serão liberados automaticamente.'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const containerClasses = isLocked
    ? 'rounded-2xl border-2 border-red-300 bg-white shadow-xl overflow-hidden max-w-4xl mx-auto'
    : isGrace
      ? 'mb-6 rounded-2xl border-2 border-red-300 bg-red-50/70 shadow-sm overflow-hidden'
      : 'mb-6 rounded-2xl border-2 border-amber-400 bg-amber-50/40 shadow-sm overflow-hidden';

  const headerBg = isLocked || isGrace ? 'bg-red-50/80 border-red-200' : 'bg-amber-50/70 border-amber-200';
  const iconClasses =
    isLocked || isGrace
      ? 'bg-red-100 text-red-700 border border-red-200'
      : 'bg-amber-100 text-amber-800 border border-amber-200';
  const badgeClasses =
    isLocked || isGrace
      ? 'bg-red-100 text-red-800 border border-red-200'
      : 'bg-amber-100 text-amber-900 border border-amber-200';

  const cpfPlaceholder = asaas?.cpfCnpjMasked
    ? `Salvo: ${asaas.cpfCnpjMasked} (opcional alterar)`
    : 'Somente números (11 ou 14 dígitos)';

  return (
    <section className={containerClasses} aria-label="Aviso mensal de pagamento Pix">
      <div className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b ${headerBg}`}>
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconClasses}`}>
            {isLocked ? (
              <Lock className="w-5 h-5" />
            ) : isGrace ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <QrCode className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">{cycle.headline}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeClasses}`}>
                {badgeText}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{cycle.message}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              <span>
                <strong className="text-slate-800">Valor mensal único:</strong> {amountLabel}
              </span>
              <span>
                <strong className="text-slate-800">Referência:</strong> {cycle.cycleLabel}
              </span>
              <span>
                <strong className="text-slate-800">Vencimento:</strong> {cycle.dueDateBr}
              </span>
              {!isLocked && (
                <span>
                  <strong className="text-slate-800">Prazo máximo antes do bloqueio:</strong>{' '}
                  {cycle.graceEndsDateBr}
                </span>
              )}
            </div>
          </div>
        </div>

        {!isLocked && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="self-start sm:self-center px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{expanded ? 'Ocultar Pix' : 'Ver dados Pix'}</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        )}
      </div>

      {(isLocked || expanded) && (
        <div className="p-4 sm:p-6 bg-white space-y-4">
          {isLocked && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              <strong>Pagamento único para ambos os sites ({amountLabel}):</strong> enquanto esta
              mensalidade estiver pendente, os clientes visualizam <em>"Voltamos em breve"</em> no{' '}
              <strong>Litoral em Movimento</strong> e no <strong>Salão Michelly</strong>. Assim que o
              Pix for pago (por qualquer um dos dois painéis), <strong>ambos os sites e painéis</strong>{' '}
              voltam ao normal automaticamente.
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
              {errorMessage}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {infoMessage}
            </div>
          )}

          {pendingPayment && pendingPayment.pixPayload ? (
            <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5 items-start">
              <div className="flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
                {pendingPayment.encodedImage ? (
                  <img
                    src={`data:image/png;base64,${pendingPayment.encodedImage}`}
                    alt="QR Code Pix Asaas"
                    className="w-48 h-48 object-contain rounded-lg bg-white p-1 border border-slate-200"
                  />
                ) : (
                  <div className="w-48 h-48 flex flex-col items-center justify-center rounded-lg bg-white border border-dashed border-amber-400 text-center p-4">
                    <QrCode className="w-9 h-9 text-amber-500 mb-2" />
                    <span className="text-xs text-slate-500">
                      Use o código Pix Copia e Cola ao lado ou abra a fatura Asaas.
                    </span>
                  </div>
                )}
                <span className="mt-2 text-[11px] text-slate-500 text-center">
                  Escaneie com o app do seu banco
                </span>
              </div>

              <div className="space-y-3 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>Assinatura Mensal Recorrente · Asaas Pix (Liberação automática dos 2 sites)</span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>
                    <strong className="text-slate-800">Cobrança:</strong>{' '}
                    <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px]">
                      {pendingPayment.paymentId || '—'}
                    </code>
                  </span>
                  <span>
                    <strong className="text-slate-800">Valor único:</strong>{' '}
                    {pendingPayment.amountFormatted || amountLabel}
                  </span>
                  {pendingPayment.dueDateBr && (
                    <span>
                      <strong className="text-slate-800">Vencimento fatura:</strong>{' '}
                      {pendingPayment.dueDateBr}
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Pix Copia e Cola (Asaas)
                  </label>
                  <textarea
                    readOnly
                    rows={3}
                    value={pendingPayment.pixPayload}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    {copiedPix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPix ? 'Pix copiado!' : 'Copiar Pix Copia e Cola'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCheckNow}
                    disabled={isChecking}
                    className="px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isChecking ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>{isChecking ? 'Verificando no Asaas...' : 'Já paguei · verificar agora'}</span>
                  </button>

                  {safeInvoiceUrl && (
                    <a
                      href={safeInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <span>Abrir fatura Asaas</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <p className="text-[11px] text-slate-500">
                  Assim que o banco confirmar este único Pix, o Asaas avisa o sistema automaticamente e
                  tanto o <strong>Litoral em Movimento</strong> quanto o <strong>Salão Michelly</strong>{' '}
                  voltam ao normal na hora.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleGeneratePix} className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Gerar Pix Automático (Asaas) · {amountLabel}/mês (cobre ambos os sites)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {asaas?.hasCpfCnpj
                    ? `CPF/CNPJ já cadastrado (${asaas.cpfCnpjMasked}). Clique abaixo para gerar o QR Code Pix desta mensalidade.`
                    : 'Informe seu CPF ou CNPJ uma única vez para ativar a cobrança recorrente via Pix no Asaas. A confirmação é automática em segundos e libera ambos os sites.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome / Razão Social
                  </label>
                  <input
                    type="text"
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Salão Michelly"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    CPF ou CNPJ {asaas?.hasCpfCnpj ? '(opcional)' : '*'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required={!asaas?.hasCpfCnpj}
                    value={cpfCnpj}
                    onChange={(e) => setCpfCnpj(e.target.value)}
                    placeholder={cpfPlaceholder}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp (opcional)
                  </label>
                  <input
                    type="tel"
                    value={mobilePhone}
                    onChange={(e) => setMobilePhone(e.target.value)}
                    placeholder="(12) 99999-9999"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <QrCode className="w-4 h-4" />
                  )}
                  <span>
                    {isGenerating
                      ? 'Gerando Pix no Asaas...'
                      : `Gerar QR Code Pix (${amountLabel})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCheckNow}
                  disabled={isChecking}
                  className="px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>{isChecking ? 'Verificando...' : 'Já paguei · verificar agora'}</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500">
                Pagamento processado com segurança via <strong>Asaas</strong>. Este pagamento único de{' '}
                <strong>{amountLabel}</strong> cobre tanto o <strong>Litoral em Movimento</strong> quanto
                o <strong>Salão Michelly</strong>. Nos próximos meses, a cobrança do dia 28 aparece entre
                os dias 25 e 28 com 2 dias de prazo extra. Nenhum dado é perdido durante bloqueios.
              </p>
            </form>
          )}
        </div>
      )}
    </section>
  );
};
