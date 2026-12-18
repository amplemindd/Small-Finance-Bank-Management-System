import React from 'react';
import { BuildingIcon, KeyIcon, ShieldCheckIcon } from '@/components/icons/BankingIcons';
import { BrandLogo } from '@/components/ui/BrandLogo';

export interface AuthBrandPanelProps {
  headline: string;
  subtitle: string;
}

const securityHighlights = [
  {
    icon: <ShieldCheckIcon size={18} />,
    title: 'Active Session Protection',
    description: 'Automatic session timeout and device-level sign-out controls',
  },
  {
    icon: <BuildingIcon size={18} />,
    title: 'Branch-Verified Security',
    description: 'Protected access aligned with your assigned banking branch',
  },
  {
    icon: <KeyIcon size={18} />,
    title: 'Multi-Layer Account Protection',
    description: 'Automated sign-in protection and continuous security monitoring',
  },
];

export function AuthBrandPanel({ headline, subtitle }: AuthBrandPanelProps) {
  return (
    <aside
      className="relative flex w-full flex-col justify-between overflow-hidden px-6 py-8 text-white lg:min-h-screen lg:w-[560px] lg:shrink-0 lg:px-12 lg:py-12"
      style={{
        background: 'linear-gradient(142deg, #071426 0%, #0B1F3A 55%, #123159 100%)',
      }}
    >
      {/* Decorative concentric rings matching Figma */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-56 hidden h-[360px] w-[360px] rounded-full border border-[#3B82F6]/15 lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-9 top-72 hidden h-[240px] w-[240px] rounded-full border border-[#3B82F6]/20 bg-[#2563EB]/10 lg:block"
      />

      {/* Top Logo */}
      <div className="relative z-10">
        <BrandLogo theme="dark" />
      </div>

      {/* Center Hero Block */}
      <div className="relative z-10 my-8 flex flex-col gap-6 lg:my-0">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#60A5FA]/35 bg-[#2563EB]/20 px-3 py-1.5">
          <ShieldCheckIcon size={14} className="text-white" />
          <span className="text-xs font-medium tracking-wide text-white">
            TRUSTED DIGITAL BANKING
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-[26px] font-bold leading-[34px] tracking-[-0.5px] text-white sm:text-[28px] sm:leading-[36px]">
            {headline}
          </h1>
          <p className="text-sm leading-5 text-[#CBD5E1]">{subtitle}</p>
        </div>

        <div className="hidden flex-col gap-3.5 sm:flex">
          {securityHighlights.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3.5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-3.5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/25 text-white">
                {item.icon}
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium leading-5 text-white">{item.title}</span>
                <span className="text-xs leading-4 text-[#CBD5E1]">{item.description}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Compliance Footer */}
      <div className="relative z-10 hidden text-xs leading-4 text-[#CBD5E1] lg:block">
        TLS 1.3 Encrypted &nbsp;·&nbsp; RBI Compliant Security &nbsp;·&nbsp; Small Finance Bank
      </div>
    </aside>
  );
}
