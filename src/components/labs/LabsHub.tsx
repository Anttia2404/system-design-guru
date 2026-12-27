import React from 'react';
import { LabId, PartId } from '../../types';
import { ZeroToMillionsStepper } from './ZeroToMillionsStepper';
import { BackOfEnvelopeCalc } from './BackOfEnvelopeCalc';
import { RateLimiterPlayground } from './RateLimiterPlayground';
import { ConsistentHashingRing } from './ConsistentHashingRing';
import { SnowflakeInspector } from './SnowflakeInspector';

interface LabsHubProps {
  activeLab: LabId;
  onSelectLab: (lab: LabId) => void;
  theme: 'light' | 'dark';
}

const LAB_TABS: { id: LabId; ch: string; partId: PartId; label: string }[] = [
  { id: 'zero-to-millions', ch: '01', partId: 'part-1', label: 'Zero to Millions' },
  { id: 'back-of-envelope', ch: '02', partId: 'part-1', label: 'Estimation Calc' },
  { id: 'rate-limiter', ch: '04', partId: 'part-2', label: 'Rate Limiter' },
  { id: 'consistent-hashing', ch: '05', partId: 'part-2', label: 'Consistent Hashing' },
  { id: 'snowflake', ch: '07', partId: 'part-2', label: 'Snowflake 64-bit' },
];

export const LabsHub: React.FC<LabsHubProps> = ({ activeLab, onSelectLab, theme }) => {
  return (
    <div className="max-w-[1120px] mx-auto px-5 sm:px-10 py-10 space-y-6">
      <header className="space-y-1.5">
        <div className="text-xs font-bold uppercase tracking-wider text-[#e74c3c]">
          Thực hành trực quan
        </div>
        <h1 className="text-[32px] sm:text-[40px] font-bold leading-tight text-[#212529] dark:text-white">
          Phòng Lab tương tác
        </h1>
      </header>

      <div className="flex items-center gap-6 overflow-x-auto overflow-y-hidden border-b border-[#ecf0f1] dark:border-[#34383f]">
        {LAB_TABS.map((tab) => {
          const active = tab.id === activeLab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectLab(tab.id)}
              className={`relative pb-3 whitespace-nowrap inline-flex items-baseline gap-2 text-[15px] font-bold transition-colors duration-150 ${
                active
                  ? 'text-[#e74c3c]'
                  : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
              }`}
            >
              <span className="font-mono text-xs opacity-75 tabular-nums">{tab.ch}</span>
              <span>{tab.label}</span>
              {active && (
                <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-[#e74c3c]" />
              )}
            </button>
          );
        })}
      </div>

      <div>
        {activeLab === 'zero-to-millions' && <ZeroToMillionsStepper theme={theme} />}
        {activeLab === 'back-of-envelope' && <BackOfEnvelopeCalc />}
        {activeLab === 'rate-limiter' && <RateLimiterPlayground />}
        {activeLab === 'consistent-hashing' && <ConsistentHashingRing />}
        {activeLab === 'snowflake' && <SnowflakeInspector />}
      </div>
    </div>
  );
};
