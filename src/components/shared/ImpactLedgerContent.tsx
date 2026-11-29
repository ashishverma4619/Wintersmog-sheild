import { memo } from 'react';
import { Leaf } from 'lucide-react';
import type { ImpactLedgerItem } from '../../types/smog';

interface ImpactLedgerContentProps {
  items: ImpactLedgerItem[];
  showCategoryColumn?: boolean;
}

export const ImpactLedgerContent = memo(function ImpactLedgerContent({
  items,
  showCategoryColumn = true,
}: ImpactLedgerContentProps) {
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600 font-bold text-[11px] bg-slate-50">
              <th scope="col" className="py-2.5 px-3">
                {showCategoryColumn ? 'Recommended Action' : 'Choice / Action'}
              </th>
              {showCategoryColumn && (
                <th scope="col" className="py-2.5 px-3">
                  Category / Timing
                </th>
              )}
              <th scope="col" className="py-2.5 px-3 text-emerald-800">
                Direct Personal Exposure Impact
              </th>
              <th scope="col" className="py-2.5 px-3 text-cyan-800">
                Community &amp; Emission Impact
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {items.map((item, idx) => (
              <tr key={`${item.action}-${idx}`} className="hover:bg-slate-50 transition">
                <td className="py-3 px-3 font-semibold text-slate-900 align-top">{item.action}</td>
                {showCategoryColumn && (
                  <td className="py-3 px-3 text-[11px] font-mono text-slate-600 align-top whitespace-nowrap">
                    {item.category}
                  </td>
                )}
                <td className="py-3 px-3 text-[11px] text-emerald-900 align-top leading-relaxed">
                  <div className="flex items-start gap-1.5">
                    <span className="text-emerald-700 font-bold shrink-0" aria-hidden="true">
                      ↓
                    </span>
                    <span className="font-medium">{item.exposure}</span>
                  </div>
                </td>
                <td className="py-3 px-3 text-[11px] text-cyan-900 align-top leading-relaxed">
                  <div className="flex items-start gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-cyan-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="font-medium">{item.community}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Ledger Cards */}
      <div className="md:hidden space-y-2.5">
        {items.map((item, idx) => (
          <div key={`${item.action}-${idx}`} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-slate-900 text-xs">{item.action}</div>
              {showCategoryColumn && (
                <span className="text-[10px] font-mono text-slate-600 shrink-0">{item.category}</span>
              )}
            </div>
            <div className="text-[11px] text-emerald-900 flex items-start gap-1.5">
              <span className="text-emerald-700 font-bold shrink-0">↓ Personal:</span>
              <span>{item.exposure}</span>
            </div>
            <div className="text-[11px] text-cyan-900 flex items-start gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-cyan-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item.community}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
});
