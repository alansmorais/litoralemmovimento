import React from 'react';

interface SiteMaintenanceOverlayProps {
  onOpenAdmin: () => void;
}

export const SiteMaintenanceOverlay: React.FC<SiteMaintenanceOverlayProps> = ({
  onOpenAdmin,
}) => {
  return (
    <div
      id="site-maintenance-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="litoral-maintenance-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-slate-950 text-slate-50"
      style={{
        background:
          'radial-gradient(circle at 50% 15%, rgba(245, 158, 11, 0.16), transparent 48%), radial-gradient(circle at 80% 85%, rgba(217, 119, 6, 0.12), transparent 42%), #020617',
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/25 bg-slate-900/95 px-7 py-10 sm:px-9 sm:py-12 text-center shadow-2xl">
        <img
          src="./images/icon-logo.jpg"
          alt="Litoral em Movimento"
          className="w-20 h-20 rounded-2xl object-cover mx-auto mb-6 border border-amber-400/30 shadow-lg"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[11px] font-bold uppercase tracking-widest mb-5">
          <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.85)]" />
          <span>Aviso aos clientes</span>
        </div>

        <h1
          id="litoral-maintenance-title"
          className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-4"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          Voltamos em breve
        </h1>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md mx-auto mb-7">
          Estamos realizando uma manutenção temporária no nosso sistema de reservas online.
          Em breve voltaremos com tudo ao normal para atender você com segurança e pontualidade!
        </p>

        <div className="w-16 h-px mx-auto mb-6 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />

        <p className="text-xs tracking-wide text-slate-400">
          Litoral em Movimento · São Paulo ⇄ Litoral Norte
        </p>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="mt-6 inline-block text-[11px] text-slate-400/80 hover:text-amber-300 underline underline-offset-4 transition-colors cursor-pointer bg-transparent border-0"
        >
          Área administrativa
        </button>
      </div>
    </div>
  );
};
