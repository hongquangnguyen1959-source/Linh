import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import {
  calculateElementDistribution,
  GAN_INFO,
  ELEMENT_MOTHER,
  ELEMENT_COLORS,
  getThapThanClass,
} from "../lib/baziEngine";

export function FiveElementsChart({
  pillars,
  dayMasterElement,
  gender,
}: {
  pillars: any[];
  dayMasterElement: string;
  gender: string;
}) {
  const data = calculateElementDistribution(pillars);

  const yearGan = pillars[0]?.gan;
  const polarity = GAN_INFO[yearGan]?.polarity;
  const isMale = gender === "male";
  let destYangYin = "Không rõ";
  if (polarity) {
    destYangYin =
      polarity === "Yang"
        ? isMale
          ? "Dương Nam"
          : "Dương Nữ"
        : isMale
          ? "Âm Nam"
          : "Âm Nữ";
  }

  const motherEl = ELEMENT_MOTHER[dayMasterElement] || "";
  const selfVal = data.find((d) => d.name === dayMasterElement)?.value || 0;
  const motherVal = data.find((d) => d.name === motherEl)?.value || 0;
  const totalSupport = selfVal + motherVal;

  // Rule of thumb for FiveElementsChart: > 40% combined is considered strong if it's out of 5.
  const isVuong = totalSupport >= 45;
  const strengthStr = isVuong ? "Thân Vượng" : "Thân Nhược";

  return (
    <div className="w-full mt-6 bg-[#F2F2EB] border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col items-center">
      <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-[0.3em] mb-2">
        Phân Bổ Ngũ Hành (Nhật Chủ: {dayMasterElement})
      </h3>
      <div className="w-full h-[320px] overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="35%"
              outerRadius="55%"
              paddingAngle={5}
              dataKey="value"
              label={({
                cx,
                cy,
                midAngle,
                innerRadius,
                outerRadius,
                value,
                name,
                x,
                y,
                textAnchor,
              }) => {
                const thapThan = getThapThanClass(
                  dayMasterElement || "",
                  name || "",
                );
                return (
                  <text
                    x={x}
                    y={y}
                    textAnchor={textAnchor}
                    dominantBaseline="central"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#475569"
                  >
                    <tspan x={x} dy="-0.6em">
                      {name} ({thapThan})
                    </tspan>
                    <tspan x={x} dy="1.2em">
                      {value}%
                    </tspan>
                  </text>
                );
              }}
              labelLine={{ stroke: "#94a3b8", strokeWidth: 1 }}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={ELEMENT_COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: any) =>
                [`${value}%`, "Tỷ lệ"] as [string, string]
              }
              contentStyle={{
                borderRadius: "8px",
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={30}
              iconSize={10}
              wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between w-full text-xs text-gray-600 gap-2 px-2">
        <div className="flex items-center gap-1.5 bg-amber-50 px-4 py-1.5 rounded-full border border-amber-100 shadow-sm">
          <span className="font-bold text-amber-800">Âm Dương:</span>
          <span className="font-medium text-amber-900">{destYangYin}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-blue-50 px-4 py-1.5 rounded-full border border-blue-100 shadow-sm">
          <span className="font-bold text-blue-800">Cường Nhược:</span>
          <span className="font-medium text-blue-900">
            {strengthStr} (Lực trợ: {totalSupport.toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  );
}
