import React, { useState, useEffect, useMemo, useRef } from "react";
import { Solar, Lunar } from "lunar-javascript";
import { Users, Save, Globe } from "lucide-react";
import { LanguageProvider, useLanguage } from "./contexts/LanguageContext";
import ProfileListModal from "./components/ProfileListModal";
import { FiveElementsChart } from "./components/FiveElementsChart";
import { TraditionalTuTruSheet } from "./components/TraditionalTuTruSheet";
import { TraditionalDaVanTable } from "./components/TraditionalDaVanTable";
import { buildTraditionalTuTruData } from "./lib/traditionalTuTru";
import {
  BaziProfile,
  loadBaziProfiles,
  saveBaziProfiles,
} from "./services/profileStorageService";
import {
  GANS,
  ZHIS,
  GAN_INFO,
  ZHI_INFO,
  TANG_DON,
  normalizeBaziZhi,
  getTruongSinh,
  getThapThan,
  getInteractionBgClass,
  getInteractionTextClass,
  NAYIN_MAP,
  ELEMENT_COLORS,
  getThaiNguyen,
  getMenhCung,
  getKhongVong,
  getShenSha,
  getBaziBirthYear,
  getActiveJieQiName,
  analyzeNatalBaziInteractions,
  calculateExactGiaoVan,
  JIE_QI_MAP,
  translateGanZhi,
} from "./lib/baziEngine";

function getInitialDate() {
  try {
    const stored = localStorage.getItem("lunar_bazi_shared_profile");
    if (stored) {
      const p = JSON.parse(stored);
      if (p && p.year) {
        return {
          name: p.name || "",
          year: p.year,
          month: p.month,
          day: p.day,
          hour: p.hour !== undefined ? p.hour : 12,
          minute: p.minute !== undefined ? p.minute : 0,
          gender: (p.gender === "female" ? "female" : "male") as "male" | "female",
          isLunar: !!p.isLunar,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  const now = new Date();
  return {
    name: "",
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    gender: "male" as "male" | "female",
    isLunar: false,
  };
}

function TuTruAppContent() {
  const { t, language, setLanguage } = useLanguage();
  const initial = useMemo(() => getInitialDate(), []);

  const [isLunarInput, setIsLunarInput] = useState<boolean>(initial.isLunar);
  const [tuTruForm, setTuTruForm] = useState<{
    name: string;
    year: number | string;
    month: number | string;
    day: number | string;
    hour: number | string;
    minute: number | string;
    gender: "male" | "female";
  }>({
    name: initial.name,
    year: initial.year,
    month: initial.month,
    day: initial.day,
    hour: initial.hour,
    minute: initial.minute,
    gender: initial.gender,
  });

  const [date, setDate] = useState<{
    name: string;
    year: number | string;
    month: number | string;
    day: number | string;
    hour: number | string;
    minute: number | string;
  }>({
    name: initial.name,
    year: initial.year,
    month: initial.month,
    day: initial.day,
    hour: initial.hour,
    minute: initial.minute,
  });

  const [gender, setGender] = useState<"male" | "female">(initial.gender);
  const [tuTruChartGenerated, setTuTruChartGenerated] = useState<boolean>(true);
  const [lunarInfo, setLunarInfo] = useState<{ lunar: any } | null>(null);

  const [selectedLiuNian, setSelectedLiuNian] = useState<number>(
    new Date().getFullYear()
  );
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(0);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [selectedHourIdx, setSelectedHourIdx] = useState<number>(-1);

  const tieuVanRef = useRef<HTMLDivElement>(null);
  const liuNianRef = useRef<HTMLDivElement>(null);
  const liuThangRef = useRef<HTMLDivElement>(null);
  const liuNgayRef = useRef<HTMLDivElement>(null);

  const [savedProfiles, setSavedProfiles] = useState<BaziProfile[]>([]);
  const [showProfileList, setShowProfileList] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    loadBaziProfiles().then((profiles) => {
      if (profiles && profiles.length > 0) {
        setSavedProfiles(profiles);
      }
    });
  }, []);

  useEffect(() => {
    try {
      const year = Number(date.year);
      const month = Number(date.month);
      const day = Number(date.day);
      const hour = date.hour === "" || date.hour === undefined ? 0 : Number(date.hour);
      const minute =
        date.minute === "" || date.minute === undefined ? 0 : Number(date.minute);
      if (
        !year ||
        year < 1 ||
        !month ||
        month < 1 ||
        month > 12 ||
        !day ||
        day < 1 ||
        day > 31 ||
        isNaN(hour) ||
        hour < 0 ||
        hour > 23 ||
        isNaN(minute) ||
        minute < 0 ||
        minute > 59
      ) {
        return;
      }
      let solarDate: any;
      if (isLunarInput) {
        const lunarDate = Lunar.fromYmd(year, month, day);
        solarDate = lunarDate.getSolar();
      } else {
        solarDate = Solar.fromYmdHms(year, month, day, hour, minute, 0);
      }
      const finalSolar = Solar.fromYmdHms(
        solarDate.getYear(),
        solarDate.getMonth(),
        solarDate.getDay(),
        hour,
        minute,
        0
      );
      setLunarInfo({ lunar: finalSolar.getLunar() });
    } catch (error) {
      console.error("Invalid date or lunar input", error);
    }
  }, [date, isLunarInput, gender]);

  const syncPrimaryProfile = (p: {
    name: string;
    year: number | string;
    month: number | string;
    day: number | string;
    hour: number | string;
    minute: number | string;
    gender: "male" | "female";
    isLunar: boolean;
  }) => {
    try {
      localStorage.setItem("lunar_bazi_shared_profile", JSON.stringify(p));
    } catch {
      // ignore storage errors
    }
  };

  const handleTuTruFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === "hour" || name === "minute") return;
    setTuTruForm((prev) => ({
      ...prev,
      [name]: name === "name" ? value : value === "" ? "" : parseInt(value, 10),
    }));
  };

  const handleGenerateTuTru = () => {
    const normalizedHour = tuTruForm.hour === "" ? 0 : tuTruForm.hour;
    const normalizedMinute = tuTruForm.minute === "" ? 0 : tuTruForm.minute;
    setDate({
      name: tuTruForm.name,
      year: tuTruForm.year,
      month: tuTruForm.month,
      day: tuTruForm.day,
      hour: normalizedHour,
      minute: normalizedMinute,
    });
    setGender(tuTruForm.gender);
    setTuTruChartGenerated(true);
    syncPrimaryProfile({
      name: tuTruForm.name,
      year: tuTruForm.year,
      month: tuTruForm.month,
      day: tuTruForm.day,
      hour: normalizedHour,
      minute: normalizedMinute,
      gender: tuTruForm.gender,
      isLunar: isLunarInput,
    });
  };

  const saveCurrentProfile = () => {
    const newProfile: BaziProfile = {
      id: Date.now().toString(),
      name: tuTruForm.name || date.name || "Người dùng",
      year: tuTruForm.year || date.year,
      month: tuTruForm.month || date.month,
      day: tuTruForm.day || date.day,
      hour: tuTruForm.hour !== "" ? tuTruForm.hour : date.hour,
      minute: tuTruForm.minute !== "" ? tuTruForm.minute : date.minute,
      gender: tuTruForm.gender,
      isLunar: isLunarInput,
      createdAt: Date.now(),
    };
    const updated = [newProfile, ...savedProfiles];
    setSavedProfiles(updated);
    saveBaziProfiles(updated);
    showToast("Đã lưu lá số thành công!");
  };

  const deleteProfile = (id: string) => {
    const updated = savedProfiles.filter((p) => p.id !== id);
    setSavedProfiles(updated);
    saveBaziProfiles(updated);
  };

  const handleImportProfiles = (imported: BaziProfile[]) => {
    const mergedMap = new Map<string, BaziProfile>();
    imported.forEach((p) => {
      if (p && p.id) mergedMap.set(p.id, p);
    });
    savedProfiles.forEach((p) => {
      if (p && p.id) mergedMap.set(p.id, p);
    });
    const updated = Array.from(mergedMap.values());
    setSavedProfiles(updated);
    saveBaziProfiles(updated);
    showToast(`Đã nhập thành công ${imported.length} lá số thân chủ!`);
  };

  const loadProfile = (profile: BaziProfile) => {
    const isProfileFemale = profile.gender === "female";
    const profileMinute = profile.minute !== undefined ? profile.minute : 0;
    const updatedForm = {
      name: profile.name,
      year: profile.year,
      month: profile.month,
      day: profile.day,
      hour: profile.hour,
      minute: profileMinute,
      gender: (isProfileFemale ? "female" : "male") as "male" | "female",
    };
    setTuTruForm(updatedForm);
    setDate({
      name: profile.name,
      year: profile.year,
      month: profile.month,
      day: profile.day,
      hour: profile.hour,
      minute: profileMinute,
    });
    setGender(updatedForm.gender);
    setIsLunarInput(!!profile.isLunar);
    setTuTruChartGenerated(true);
    setShowProfileList(false);
    syncPrimaryProfile({
      name: profile.name,
      year: profile.year,
      month: profile.month,
      day: profile.day,
      hour: profile.hour,
      minute: profileMinute,
      gender: updatedForm.gender,
      isLunar: !!profile.isLunar,
    });
  };

  const pillars = useMemo(() => {
    if (!lunarInfo?.lunar) return [];
    const eightChar = lunarInfo.lunar.getEightChar();
    eightChar.setSect(2);
    const yearNaYinRaw = eightChar.getYearNaYin();
    const monthNaYinRaw = eightChar.getMonthNaYin();
    const dayNaYinRaw = eightChar.getDayNaYin();
    const timeNaYinRaw = eightChar.getTimeNaYin();
    return [
      {
        label: t("bazi.year"),
        gan: t(translateGanZhi(eightChar.getYearGan())),
        zhi: normalizeBaziZhi(t(translateGanZhi(eightChar.getYearZhi()))),
        nayin: t(NAYIN_MAP[yearNaYinRaw] || yearNaYinRaw),
      },
      {
        label: t("bazi.month"),
        gan: t(translateGanZhi(eightChar.getMonthGan())),
        zhi: normalizeBaziZhi(t(translateGanZhi(eightChar.getMonthZhi()))),
        nayin: t(NAYIN_MAP[monthNaYinRaw] || monthNaYinRaw),
      },
      {
        label: t("bazi.day"),
        gan: t(translateGanZhi(eightChar.getDayGan())),
        zhi: normalizeBaziZhi(t(translateGanZhi(eightChar.getDayZhi()))),
        nayin: t(NAYIN_MAP[dayNaYinRaw] || dayNaYinRaw),
      },
      {
        label: t("bazi.gio"),
        gan: t(translateGanZhi(eightChar.getTimeGan())),
        zhi: normalizeBaziZhi(t(translateGanZhi(eightChar.getTimeZhi()))),
        nayin: t(NAYIN_MAP[timeNaYinRaw] || timeNaYinRaw),
      },
    ];
  }, [lunarInfo?.lunar, t]);

  const dayGan = pillars[2]?.gan || "";

  const liuNianYears = useMemo(() => {
    if (!lunarInfo?.lunar || !dayGan) return [];
    const birthYear = getBaziBirthYear(lunarInfo.lunar);
    return Array.from({ length: 100 }, (_, index) => {
      const currentYear = birthYear + index;
      const solarYear = Solar.fromYmdHms(currentYear, 7, 1, 12, 0, 0);
      const ecYear = solarYear.getLunar().getEightChar();
      const gz = translateGanZhi(ecYear.getYear());
      const [g, rawZ] = gz.split(" ");
      const z = normalizeBaziZhi(rawZ || "");
      return {
        year: currentYear,
        g,
        z,
        ttGan: getThapThan(dayGan, g),
        ttZhi: getThapThan(dayGan, TANG_DON[z]?.[0] || ""),
      };
    });
  }, [lunarInfo?.lunar, dayGan]);

  const baziMonths = useMemo(() => {
    if (!selectedLiuNian) return [];
    let solar = Solar.fromYmdHms(selectedLiuNian, 1, 15, 12, 0, 0);
    while (true) {
      const ec = solar.getLunar().getEightChar();
      ec.setSect(2);
      if (translateGanZhi(ec.getMonthZhi()) === "Dần") {
        break;
      }
      solar = solar.next(1);
    }
    const months = [];
    for (let i = 0; i < 12; i++) {
      const currentMonthDays = [];
      const ecStart = solar.getLunar().getEightChar();
      ecStart.setSect(2);
      const currentGanZhi = translateGanZhi(ecStart.getMonth());
      const currentZhi = translateGanZhi(ecStart.getMonthZhi());
      const currentGan = translateGanZhi(ecStart.getMonthGan());
      while (true) {
        currentMonthDays.push(solar);
        solar = solar.next(1);
        const ecNext = solar.getLunar().getEightChar();
        ecNext.setSect(2);
        if (translateGanZhi(ecNext.getMonth()) !== currentGanZhi) {
          break;
        }
      }
      months.push({
        name: currentZhi,
        ganZhi: currentGanZhi,
        gan: currentGan,
        zhi: currentZhi,
        days: currentMonthDays,
      });
    }
    return months;
  }, [selectedLiuNian]);

  useEffect(() => {
    setTimeout(() => {
      const currentYear = new Date().getFullYear();
      if (tieuVanRef.current) {
        const el = tieuVanRef.current.querySelector(
          `[data-year="${currentYear}"]`
        );
        if (el) {
          tieuVanRef.current.scrollTo({
            left: (el as HTMLElement).offsetLeft - 60,
            behavior: "smooth",
          });
        }
      }
      if (liuNianRef.current) {
        const el = liuNianRef.current.querySelector(
          `[data-year="${currentYear}"]`
        );
        if (el) {
          liuNianRef.current.scrollTo({
            left: (el as HTMLElement).offsetLeft - 60,
            behavior: "smooth",
          });
        }
      }
      if (liuThangRef.current) {
        liuThangRef.current.scrollTo({ left: 0, behavior: "smooth" });
      }
      if (liuNgayRef.current) {
        liuNgayRef.current.scrollTo({ left: 0, behavior: "smooth" });
      }
    }, 100);
  }, [lunarInfo]);

  useEffect(() => {
    if (liuThangRef.current) {
      liuThangRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
    if (liuNgayRef.current) {
      liuNgayRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  }, [selectedLiuNian, selectedMonthIdx]);

  const traditionalData = useMemo(() => {
    if (!tuTruChartGenerated || !lunarInfo?.lunar || pillars.length < 4) return null;
    return buildTraditionalTuTruData(
      lunarInfo.lunar,
      pillars,
      gender,
      date.name || tuTruForm.name
    );
  }, [tuTruChartGenerated, lunarInfo?.lunar, pillars, gender, date.name, tuTruForm.name]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-slate-900">
      {/* Compact Header */}
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-12 flex items-center justify-between gap-4">
          <h1 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 tracking-tight whitespace-nowrap">
            Lá Số Tứ Trụ Bát Tự
          </h1>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLanguage("vi")}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${language === "vi" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${language === "en" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Inline Toast */}
      {toastMsg && (
        <div className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700">
          {toastMsg}
        </div>
      )}

      {/* Exact Tu Tru Tab Content */}
      <main className="flex flex-1 p-2 sm:p-3 max-w-6xl mx-auto w-full bg-[#FDFBF7] text-slate-900 overflow-auto flex-col pb-10">
        {/* Local TuTru Form */}
        <div className="bg-[#EFECE5] rounded-[16px] p-2 sm:p-3 mb-4 shadow-sm w-full max-w-[440px] mx-auto border border-[#E0DED5]">
          <div className="flex flex-col gap-2">
             
             <input name="name" placeholder={t("form.name", "Họ tên")} value={tuTruForm.name} onChange={handleTuTruFormChange} aria-label={t("form.name", "Họ tên")} className="w-full px-3 py-2.5 rounded-[12px] border-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] bg-white text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20" />
             
             <div className="flex gap-2 w-full">
                 <div className="flex flex-1 justify-center bg-[#E6E4DD] rounded-[12px] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)]">
                   <button onClick={() => setTuTruForm(p => ({...p, gender:"male"}))} className={`flex-1 py-1.5 rounded-[10px] text-[11px] font-black uppercase transition-all ${tuTruForm.gender === "male" ? "bg-white text-slate-600 shadow-sm" : "text-[#7B8A9E] hover:text-slate-600"}`}>Nam</button>
                   <button onClick={() => setTuTruForm(p => ({...p, gender:"female"}))} className={`flex-1 py-1.5 rounded-[10px] text-[11px] font-black uppercase transition-all ${tuTruForm.gender === "female" ? "bg-white text-pink-500 shadow-sm" : "text-[#7B8A9E] hover:text-slate-600"}`}>Nữ</button>
                 </div>
                 <div className="flex flex-1 justify-center bg-[#E6E4DD] rounded-[12px] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)]">
                   <button onClick={() => setIsLunarInput(false)} className={`flex-1 py-1.5 rounded-[10px] text-[11px] font-black uppercase transition-all ${!isLunarInput ? "bg-white text-amber-600 shadow-sm" : "text-[#7B8A9E] hover:text-slate-600"}`}>DL</button>
                   <button onClick={() => setIsLunarInput(true)} className={`flex-1 py-1.5 rounded-[10px] text-[11px] font-black uppercase transition-all ${isLunarInput ? "bg-white text-slate-600 shadow-sm" : "text-[#7B8A9E] hover:text-slate-600"}`}>ÂL</button>
                 </div>
             </div>

             <div className="flex gap-1.5 w-full">
               <div className="flex-1 flex flex-col relative">
                 <span className="absolute top-1 left-0 right-0 text-center text-[8px] font-black text-slate-400 uppercase tracking-widest">{t("form.day", "Ngày")}</span>
                 <input type="number" min={1} max={31} name="day" value={tuTruForm.day} onChange={handleTuTruFormChange} aria-label={t("form.day", "Ngày")} className="w-full h-11 pt-4 pb-1 rounded-[12px] shadow-[inset_0_0_0_1px_#E2E8F0] bg-white text-sm font-black text-center outline-none focus:shadow-[inset_0_0_0_1.5px_#3B82F6] px-0 transition-all flex items-center justify-center" />
               </div>
               <div className="flex-1 flex flex-col relative">
                 <span className="absolute top-1 left-0 right-0 text-center text-[8px] font-black text-slate-400 uppercase tracking-widest">{t("form.month", "Tháng")}</span>
                 <input type="number" min={1} max={12} name="month" value={tuTruForm.month} onChange={handleTuTruFormChange} aria-label={t("form.month", "Tháng")} className="w-full h-11 pt-4 pb-1 rounded-[12px] shadow-[inset_0_0_0_1px_#E2E8F0] bg-white text-sm font-black text-center outline-none focus:shadow-[inset_0_0_0_1.5px_#3B82F6] px-0 transition-all flex items-center justify-center" />
               </div>
               <div className="flex-[1.35] flex flex-col relative">
                 <span className="absolute top-1 left-0 right-0 text-center text-[8px] font-black text-slate-400 uppercase tracking-widest">{t("form.year", "Năm")}</span>
                 <input type="number" min={1900} max={2100} name="year" value={tuTruForm.year} onChange={handleTuTruFormChange} aria-label={t("form.year", "Năm")} className="w-full h-11 pt-4 pb-1 rounded-[12px] shadow-[inset_0_0_0_1px_#E2E8F0] bg-white text-sm font-black text-center outline-none focus:shadow-[inset_0_0_0_1.5px_#3B82F6] px-0 transition-all flex items-center justify-center" />
               </div>
               <div className="flex-1 flex flex-col relative">
                 <span className="absolute top-1 left-0 right-0 text-center text-[8px] font-black text-amber-500 uppercase tracking-widest pointer-events-none">{t("form.hour", "Giờ")}</span>
                 <input
                   type="number"
                   min={0}
                   max={23}
                   name="hour"
                   value={tuTruForm.hour}
                   readOnly
                   inputMode="none"
                   onChange={handleTuTruFormChange}
                   onBeforeInput={(e) => e.preventDefault()}
                   onKeyDown={(e) => e.preventDefault()}
                   onPaste={(e) => e.preventDefault()}
                   onDrop={(e) => e.preventDefault()}
                   onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
                   aria-label={t("form.hour", "Giờ")}
                   className="w-full h-11 pt-4 pb-1 rounded-[12px] shadow-[inset_0_0_0_1px_#FDE68A] bg-[#FFFBEB] text-amber-600 text-sm font-black text-center outline-none focus:shadow-[inset_0_0_0_1.5px_#F59E0B] px-0 transition-all flex items-center justify-center caret-transparent select-none"
                 />
               </div>
               <div className="flex-1 flex flex-col relative">
                 <span className="absolute top-1 left-0 right-0 text-center text-[8px] font-black text-amber-500 uppercase tracking-widest pointer-events-none">{t("form.minute", "Phút")}</span>
                 <input
                   type="number"
                   min={0}
                   max={59}
                   name="minute"
                   value={tuTruForm.minute}
                   readOnly
                   inputMode="none"
                   onChange={handleTuTruFormChange}
                   onBeforeInput={(e) => e.preventDefault()}
                   onKeyDown={(e) => e.preventDefault()}
                   onPaste={(e) => e.preventDefault()}
                   onDrop={(e) => e.preventDefault()}
                   onWheel={(e) => (e.currentTarget as HTMLInputElement).blur()}
                   aria-label={t("form.minute", "Phút")}
                   className="w-full h-11 pt-4 pb-1 rounded-[12px] shadow-[inset_0_0_0_1px_#FDE68A] bg-[#FFFBEB] text-amber-600 text-sm font-black text-center outline-none focus:shadow-[inset_0_0_0_1.5px_#F59E0B] px-0 transition-all flex items-center justify-center caret-transparent select-none"
                 />
               </div>
             </div>

             <div className="flex gap-2 w-full">
                 <button onClick={() => setShowProfileList(true)} className="flex-[1.2] bg-white hover:bg-slate-50 text-slate-700 h-11 rounded-[12px] text-[10px] font-black uppercase shadow-sm border border-slate-200 flex items-center justify-center gap-1.5" title={t("label.list", "Danh Sách")}>
                   <Users className="w-3.5 h-3.5" /> DS
                 </button>
                 <button onClick={() => { handleGenerateTuTru(); setTimeout(saveCurrentProfile, 100); }} className="w-11 bg-[#EB6E00] hover:bg-[#D96500] text-white h-11 rounded-[12px] transition-all shadow-sm flex items-center justify-center shrink-0" title={t("label.saveProfile", "Lưu Lá Số")}>
                   <Save className="w-4 h-4" />
                 </button>
                 <button onClick={handleGenerateTuTru} className="flex-[3] bg-[#5252FF] hover:bg-[#4646E8] text-white font-black h-11 rounded-[12px] text-[12px] uppercase tracking-widest shadow-[0_4px_10px_rgba(82,82,255,0.3)] flex items-center justify-center gap-2 active:scale-[0.98]">
                    Lập Lá Số
                 </button>
             </div>
          </div>
        </div>

        {(() => {
            const renderChartContent = () => {
              if (!tuTruChartGenerated || !lunarInfo) {
                return (
                  <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 flex flex-col items-center justify-center text-center space-y-3 shadow-sm mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
                      <Globe className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-800">Chưa lập lá số Bát Tự</h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Nhập thông tin ngày tháng năm sinh ở trên rồi bấm &ldquo;Lập Lá Số&rdquo;.
                      </p>
                    </div>
                  </div>
                );
              }

            const lunar = lunarInfo.lunar;
            if (!lunar) return null;

            const solarBirth = lunar.getSolar();
            const year = solarBirth.getYear();
            const month = solarBirth.getMonth();
            const day = solarBirth.getDay();
            const hour = solarBirth.getHour();
            const minute = solarBirth.getMinute();
            const padMinute = String(minute).padStart(2, "0");

            const yearZhi = pillars[0].zhi;
            const monthZhi = pillars[1].zhi;
            const dayZhi = pillars[2].zhi;
            const hourZhi = pillars[3].zhi;

            // Luck Cycles (Đại Vận) - Chuẩn 12 Tiết Lệnh, tỷ lệ 1:120, cộng trực tiếp ngày sinh dương lịch
            const eightChar = lunar.getEightChar();
            eightChar.setSect(2);
            const giaoVan = calculateExactGiaoVan(lunar, pillars[0].gan, gender);
            const isForward = giaoVan.isForward;

            const diffDaysVal = giaoVan.diffDaysVal;
            const diffHoursVal = giaoVan.diffHoursVal;
            const diffMinsVal = giaoVan.diffMinsVal;
            const startYear = giaoVan.firstStartYear;
            const startMonth = giaoVan.giaoVanMonth;
            const baziBirthYear = giaoVan.baziBirthYear;
            const activeJieQiName = getActiveJieQiName(lunar);
            const targetJieNameVi = giaoVan.targetJieNameVi;

            const nowYear = new Date().getFullYear();

            // Xây dựng danh sách Đại Vận hiển thị: cột Trước Đại Vận (Trụ Tháng) + 10 Đại Vận chính (i = 0..9)
            const daYunDisplayItems: Array<{
              key: string;
              isPreLuck: boolean;
              g: string;
              z: string;
              ageText: string;
              subText: string;
              isCurrentLuck: boolean;
            }> = [];

            if (startYear > baziBirthYear) {
              const preEndYear = startYear - 1;
              const preEndAge = preEndYear - baziBirthYear + 1;
              daYunDisplayItems.push({
                key: "pre-luck",
                isPreLuck: true,
                g: pillars[1].gan,
                z: pillars[1].zhi,
                ageText: preEndAge > 1 ? `1-${preEndAge}t` : "1t",
                subText:
                  preEndYear > baziBirthYear
                    ? `${baziBirthYear}-${preEndYear}`
                    : `${baziBirthYear}`,
                isCurrentLuck: nowYear >= baziBirthYear && nowYear <= preEndYear,
              });
            }

            const padMonth = String(startMonth).padStart(2, "0");
            const monthGanIdx = GANS.indexOf(pillars[1].gan);
            const monthZhiIdx = ZHIS.indexOf(normalizeBaziZhi(pillars[1].zhi));
            const daYunDir = isForward ? 1 : -1;

            for (let i = 0; i < 10; i++) {
              const step = i + 1;
              const g = GANS[((monthGanIdx + daYunDir * step) % 10 + 10) % 10] || "";
              const z = ZHIS[((monthZhiIdx + daYunDir * step) % 12 + 12) % 12] || "";
              const startYearLabel = startYear + i * 10;
              const startAgeLabel = startYearLabel - baziBirthYear + 1;
              daYunDisplayItems.push({
                key: `dy-${i}`,
                isPreLuck: false,
                g,
                z,
                ageText: `${startAgeLabel}t`,
                subText: `T${padMonth}-${startYearLabel}`,
                isCurrentLuck:
                  nowYear >= startYearLabel && nowYear < startYearLabel + 10,
              });
            }

            // Prepare Minor Cycles (Tiểu Vận anchored to Bazi Birth Year)
            const shiftedXiaoYunMap: Record<
              number,
              { g: string; z: string; ttGan: string; ttZhi: string; cungTieuHan: string; age: number }
            > = {};

            const birthYear = baziBirthYear;
            const hGan = pillars[3]?.gan || "";
            const hourGanIdx = GANS.indexOf(hGan);
            const hourZhiIdx = ZHIS.indexOf(hourZhi);
            const xiaoYunDirection = isForward ? 1 : -1;

            const yZhiIdx = ZHIS.indexOf(yearZhi);
            let startTieuHanZhiIdx = 1; // Sửu
            if ([8, 0, 4].includes(yZhiIdx)) {
              startTieuHanZhiIdx = 10; // Tuất (Thân Tý Thìn)
            } else if ([2, 6, 10].includes(yZhiIdx)) {
              startTieuHanZhiIdx = 4; // Thìn (Dần Ngọ Tuất)
            } else if ([5, 9, 1].includes(yZhiIdx)) {
              startTieuHanZhiIdx = 7; // Mùi (Tỵ Dậu Sửu)
            } else {
              startTieuHanZhiIdx = 1; // Sửu (Hợi Mão Mùi)
            }
            const tieuHanDirection = gender === "male" ? 1 : -1;

            for (let i = 0; i < 100; i++) {
              const targetYear = birthYear + i;
              const age = i + 1; // Tuổi mụ (1 tuổi mụ tại năm sinh Bát Tự)
              const gIdx = ((hourGanIdx + xiaoYunDirection * age) % 10 + 10) % 10;
              const zIdx = ((hourZhiIdx + xiaoYunDirection * age) % 12 + 12) % 12;
              const g = GANS[gIdx] || "";
              const z = ZHIS[zIdx] || "";

              const hanZhiIdx =
                ((startTieuHanZhiIdx + tieuHanDirection * (age - 1)) % 12 + 12) % 12;
              const cungTieuHan = ZHIS[hanZhiIdx] || "";

              shiftedXiaoYunMap[targetYear] = {
                g,
                z,
                ttGan: getThapThan(dayGan, g),
                ttZhi: getThapThan(dayGan, TANG_DON[z]?.[0] || ""),
                cungTieuHan,
                age,
              };
            }

            const thaiNguyen = getThaiNguyen(pillars[1].gan, pillars[1].zhi);
            const nienKhong = getKhongVong(pillars[0].gan, pillars[0].zhi);
            const nhatKhong = getKhongVong(pillars[2].gan, pillars[2].zhi);
            const commonShenSha = getShenSha(
              dayGan,
              yearZhi,
              monthZhi,
              dayZhi,
              hourZhi,
              pillars[0].gan,
              pillars,
            );
            const natalInter = analyzeNatalBaziInteractions(pillars);

            const menhCung = getMenhCung(
              ZHIS.indexOf(pillars[1].zhi),
              ZHIS.indexOf(pillars[3].zhi),
              pillars[0].gan,
            );

            return (
              <div className="flex flex-col gap-3">

                <div className="flex flex-col border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
                  {/* Header Row */}
                  <div className="p-3 sm:p-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap gap-x-6 gap-y-2 text-[10px] sm:text-xs">
                    <div className="flex gap-2">
                      <span className="font-bold text-slate-400 capitalize">
                        Dương / Âm lịch (GMT+7):
                      </span>
                      <span className="font-bold text-slate-800">
                        {day}/{month}/{year} ({hour}h{padMinute}) — ÂL {lunar.getDay()}/
                        {Math.abs(lunar.getMonth())}/{lunar.getYear()}
                        {activeJieQiName ? ` — Tiết ${activeJieQiName}` : ""}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-bold text-slate-400 capitalize">
                        Thai Nguyên:
                      </span>
                      <span className="font-bold text-slate-800">
                        {thaiNguyen}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-bold text-slate-400 capitalize">
                        Cung mệnh:
                      </span>
                      <span className="font-bold text-slate-800">
                        {menhCung}
                      </span>
                    </div>
                  </div>

                  {/* Bazi Table Structure */}
                  <div className="w-full overflow-hidden">
                    <table className="w-full table-fixed border-collapse text-center text-[9px] sm:text-[10px] md:text-[11px]">
                      <thead>
                        <tr className="bg-slate-100/50 border-b border-slate-200">
                          <th className="p-1 sm:p-2 border-r border-slate-200 w-16 sm:w-24 text-[8px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-tight">
                            Trụ
                          </th>
                          <th className="p-1 sm:p-2 border-r border-slate-200 font-black text-slate-600 leading-tight">
                            Năm sinh
                            <br />
                            <span className="text-[8px] sm:text-[9px] font-bold text-slate-400">
                              (Niên trụ)
                            </span>
                          </th>
                          <th className="p-1 sm:p-2 border-r border-slate-200 font-black text-slate-600 leading-tight">
                            Tháng sinh
                            <br />
                            <span className="text-[8px] sm:text-[9px] font-bold text-slate-400">
                              (Nguyệt trụ)
                            </span>
                          </th>
                          <th className="p-1 sm:p-2 border-r border-slate-200 font-black text-blue-700 bg-blue-50/30 leading-tight">
                            Ngày sinh
                            <br />
                            <span className="text-[8px] sm:text-[9px] font-bold text-blue-400">
                              (Nhật trụ)
                            </span>
                          </th>
                          <th className="p-1 sm:p-2 font-black text-slate-600 leading-tight">
                            Giờ sinh
                            <br />
                            <span className="text-[8px] sm:text-[9px] font-bold text-slate-400">
                              (Thời trụ)
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {/* DƯƠNG LỊCH */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest">
                            DƯƠNG LỊCH
                          </td>
                          <td className="p-1 sm:p-2 border-r border-slate-100 font-mono text-slate-500 font-bold text-[9px] sm:text-[11px]">
                            {year}
                          </td>
                          <td className="p-1 sm:p-2 border-r border-slate-100 font-mono text-slate-500 font-bold text-[9px] sm:text-[11px]">
                            {month}
                          </td>
                          <td className="p-1 sm:p-2 border-r border-slate-100 font-mono font-bold bg-blue-50/10 text-blue-900 text-[9px] sm:text-[11px]">
                            {day}
                          </td>
                          <td className="p-1 sm:p-2 font-mono text-slate-500 font-bold text-[9px] sm:text-[11px]">
                            {hour}:{padMinute}
                          </td>
                        </tr>
                        {/* CHỦ TINH */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest">
                            CHỦ TINH
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 font-bold uppercase ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              {i === 2 ? (
                                <span className="text-amber-600">NHẬT CHỦ</span>
                              ) : (
                                <span className="text-slate-500">
                                  {getThapThan(dayGan, p.gan)}
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                        {/* BÁT TỰ */}
                        <tr className="h-20 sm:h-28">
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest">
                            BÁT TỰ
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 ${i === 2 ? "bg-blue-50/20" : ""}`}
                            >
                              <div className="flex flex-col items-center justify-center gap-1 sm:gap-2">
                                <div
                                  className="text-2xl sm:text-3xl font-black drop-shadow-sm"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[GAN_INFO[p.gan]?.element],
                                  }}
                                >
                                  {p.gan}
                                </div>
                                <div
                                  className="text-2xl sm:text-3xl font-black drop-shadow-sm"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[ZHI_INFO[p.zhi]?.element],
                                  }}
                                >
                                  {p.zhi}
                                </div>
                              </div>
                            </td>
                          ))}
                        </tr>
                        {/* CAN TÀNG */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            CAN TÀNG
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 align-top ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              <div className="flex flex-col items-center py-0.5">
                                {(TANG_DON[p.zhi] || []).map((tg, idx) => (
                                  <div
                                    key={idx}
                                    className="flex flex-col items-center py-1 sm:py-1.5 w-full border-b border-slate-100 last:border-0"
                                  >
                                    <span
                                      className="font-black text-[12px] sm:text-[14px] leading-none mb-0.5"
                                      style={{
                                        color:
                                          ELEMENT_COLORS[GAN_INFO[tg]?.element],
                                      }}
                                    >
                                      {tg}
                                    </span>
                                    <div className="flex flex-col items-center -gap-0.5">
                                      <span className="text-[8px] sm:text-[9px] text-slate-700 font-black uppercase tracking-tighter leading-tight">
                                        {getThapThan(dayGan, tg)}
                                      </span>
                                      <span className="text-[6.5px] sm:text-[7.5px] text-slate-400 font-bold uppercase tracking-[0.1em] opacity-80 leading-tight">
                                        {getTruongSinh(tg, p.zhi)}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          ))}
                        </tr>
                        {/* TINH VẬN (Trường Sinh của Nhật Chủ tại 4 Chi) */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            TINH VẬN
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 font-black uppercase text-slate-500 ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              {getTruongSinh(dayGan, p.zhi)}
                            </td>
                          ))}
                        </tr>
                        {/* NGUYỆT LỆNH (Can trụ tại Chi Tháng) */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            NGUYỆT LỆNH
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 font-black uppercase text-slate-500 ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              {getTruongSinh(p.gan, pillars[1].zhi)}
                            </td>
                          ))}
                        </tr>
                        {/* TỰ TỌA (Can trụ tại chính Chi trụ đó) */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            TỰ TỌA
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 font-black uppercase text-slate-500 ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              {getTruongSinh(p.gan, p.zhi)}
                            </td>
                          ))}
                        </tr>
                        {/* THẦN SÁT */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            THẦN SÁT
                          </td>
                          {pillars.map((p, i) => {
                            const key =
                              i === 0
                                ? "year"
                                : i === 1
                                  ? "month"
                                  : i === 2
                                    ? "day"
                                    : "hour";
                            return (
                              <td
                                key={i}
                                className={`p-1 sm:p-2 border-r border-slate-100 align-top ${i === 2 ? "bg-blue-50/10" : ""}`}
                              >
                                <div className="flex flex-wrap justify-center gap-x-1 gap-y-0.5 py-1">
                                  {(commonShenSha[key] || []).map((s, idx) => (
                                    <span
                                      key={idx}
                                      className="text-[7px] sm:text-[9px] font-bold text-slate-600 bg-slate-50 border border-slate-100 px-0.5 sm:px-1 rounded-sm whitespace-nowrap shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                                    >
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                        {/* NẠP ÂM */}
                        <tr>
                          <td className="p-1 sm:p-2 bg-slate-50 border-r border-slate-200 font-bold text-slate-400 uppercase text-[7px] sm:text-[8px] tracking-widest leading-tight">
                            NẠP ÂM
                          </td>
                          {pillars.map((p, i) => (
                            <td
                              key={i}
                              className={`p-1 sm:p-2 border-r border-slate-100 font-bold text-[8px] sm:text-[10px] text-slate-500 ${i === 2 ? "bg-blue-50/10" : ""}`}
                            >
                              {p.nayin}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="p-2.5 sm:p-3 bg-slate-800 border-t border-slate-700 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2 sm:gap-3">
                    <div className="text-[10px] sm:text-[11px] text-slate-200 font-semibold leading-relaxed flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-amber-300 font-bold">
                        {giaoVan.giaoVanNote}
                      </span>
                      <span className="text-slate-400 border-l border-slate-600 pl-3 text-[9px] sm:text-[10px] font-medium">
                        ({isForward ? "Thuận hành tới tiết" : "Nghịch hành về tiết"}{" "}
                        <span className="text-emerald-300 font-bold uppercase">
                          {targetJieNameVi}
                        </span>{" "}
                        cách {diffDaysVal} ngày {diffHoursVal}h {diffMinsVal}p)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 self-end lg:self-auto">
                      <span className="text-[8px] text-slate-400 uppercase font-black tracking-widest">
                        Bát tự đồ
                      </span>
                      <div className="h-px bg-slate-600 w-8"></div>
                    </div>
                  </div>
                </div>
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#2C3E50] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      ĐẠI
                      <br />
                      VẬN
                    </span>
                    <div className="w-5 h-[2px] bg-blue-500 my-2 rounded-full"></div>
                    <span className="text-[8px] font-medium opacity-60 text-center uppercase tracking-tighter">
                      10 Năm
                    </span>
                  </div>

                  <div
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-stretch w-full">
                      {daYunDisplayItems.map((item) => {
                        const { g, z, isPreLuck, ageText, subText, isCurrentLuck } = item;
                        const ttGan = getThapThan(dayGan, g);
                        const ttZhi = getThapThan(
                          dayGan,
                          TANG_DON[z]?.[0] || "",
                        );
                        const elementGan = GAN_INFO[g]?.element || "Wood";
                        const elementZhi = ZHI_INFO[z]?.element || "Wood";
                        const bgClass = getInteractionBgClass(g, z, pillars);
                        const txtClass = getInteractionTextClass(g, z, pillars);

                        return (
                          <div
                            key={item.key}
                            className={`flex flex-col items-center justify-between border-r border-slate-200 min-w-[46px] sm:min-w-[56px] md:min-w-[64px] lg:min-w-[72px] flex-1 shrink-0 py-1.5 sm:py-3 transition-all ${
                              bgClass ||
                              (isCurrentLuck
                                ? "bg-blue-50"
                                : isPreLuck
                                  ? "bg-slate-50/80"
                                  : "bg-white")
                            } ${isCurrentLuck ? "ring-2 ring-inset ring-blue-400/30" : ""}`}
                          >
                            <div className="flex flex-col items-center w-full">
                              <span
                                className={`${txtClass} text-[7px] sm:text-[9px] font-black tracking-widest uppercase mb-0.5`}
                              >
                                {t(ttGan)}
                              </span>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{ color: ELEMENT_COLORS[elementGan] }}
                              >
                                {t(g)}
                              </div>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{ color: ELEMENT_COLORS[elementZhi] }}
                              >
                                {t(z)}
                              </div>
                              <span
                                className={`${txtClass} text-[7px] sm:text-[9px] font-black tracking-widest uppercase mt-0.5`}
                              >
                                {t(ttZhi)}
                              </span>
                            </div>

                            <div className="mt-2 text-center leading-none">
                              <div className="text-[10px] sm:text-xs font-black text-slate-800">
                                {ageText}
                              </div>
                              <div className="text-[8px] sm:text-[9px] font-mono font-bold text-slate-500 mt-0.5 whitespace-nowrap">
                                {subText}
                              </div>
                            </div>

                            {isCurrentLuck ? (
                              <div className="mt-1 bg-blue-600 text-[6px] px-1.5 py-0.5 rounded-full text-white font-bold uppercase tracking-tighter">
                                Hiện tại
                              </div>
                            ) : isPreLuck ? (
                              <div className="mt-1 bg-slate-200 text-[6px] px-1.5 py-0.5 rounded-full text-slate-700 font-bold uppercase tracking-tighter">
                                Trước ĐV
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Minor Cycles (Tiểu Vận / Tiểu Hạn) */}
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#34495E] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      TIỂU
                      <br />
                      VẬN
                    </span>
                    <div className="w-5 h-[2px] bg-amber-500 my-1.5 rounded-full"></div>
                    <span className="text-[7px] font-medium opacity-70 text-center uppercase tracking-tighter leading-tight">
                      Tiểu Hạn
                    </span>
                  </div>

                  <div
                    ref={tieuVanRef}
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-stretch w-full">
                      {liuNianYears.map((item) => {
                        const currentYear = item.year;
                        const xy = shiftedXiaoYunMap[currentYear];
                        if (!xy)
                          return (
                            <div
                              key={currentYear}
                              className="w-[50px] sm:w-[65px] overflow-hidden border-r border-slate-200 flex items-center justify-center bg-slate-50 opacity-40"
                            >
                              <span className="text-[8px] font-mono font-bold text-slate-300">
                                {currentYear}
                              </span>
                            </div>
                          );

                        const { g, z, ttGan, ttZhi, cungTieuHan, age } = xy;
                        const isSelected = selectedLiuNian === currentYear;
                        const isNow = new Date().getFullYear() === currentYear;
                        const bgClass = getInteractionBgClass(g, z, pillars);
                        const txtClass = getInteractionTextClass(g, z, pillars);

                        return (
                          <div
                            key={currentYear}
                            data-year={currentYear}
                            onClick={() => {
                              setSelectedLiuNian(currentYear);
                              setSelectedMonthIdx(0);
                              setSelectedDayIdx(0);
                            }}
                            className={`flex flex-col items-center justify-between border-r border-slate-200 w-[8.333333%] shrink-0 py-1.5 sm:py-3 cursor-pointer transition-all ${
                              bgClass ||
                              (isSelected ? "bg-amber-50" : "bg-white")
                            } ${isSelected ? "ring-2 ring-inset ring-amber-400/40" : ""} hover:opacity-80`}
                            title={`Tiểu vận: ${g} ${z} (${ttGan} / ${ttZhi}) - Cung Tiểu Hạn: ${cungTieuHan} - Tuổi: ${age} tuổi mụ`}
                          >
                            <div className="flex flex-col items-center w-full">
                              <span
                                className={`${txtClass} text-[6px] sm:text-[7px] font-black uppercase tracking-tighter mb-0.5`}
                              >
                                {t(ttGan)}
                              </span>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{
                                   color: ELEMENT_COLORS[GAN_INFO[g]?.element],
                                }}
                              >
                                {t(g)}
                              </div>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{
                                  color: ELEMENT_COLORS[ZHI_INFO[z]?.element],
                                }}
                              >
                                {t(z)}
                              </div>
                              <span
                                className={`${txtClass} text-[6px] sm:text-[7px] font-black uppercase tracking-tighter mt-0.5`}
                              >
                                {t(ttZhi)}
                              </span>
                            </div>

                            <div className="mt-1 flex flex-col items-center leading-none">
                              <span
                                className={`text-[9px] sm:text-[10px] font-mono font-black ${isSelected ? "text-amber-800" : "text-slate-500"}`}
                              >
                                {currentYear}
                              </span>
                              <span className="text-[7px] text-slate-400 font-medium scale-90 mt-0.5">
                                {age}t · {cungTieuHan}
                              </span>
                              {isNow && (
                                <div className="mt-0.5 w-1.5 h-1.5 bg-red-500 rounded-full shadow-[0_0_5px_rgba(239,68,68,0.3)]"></div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Annual Cycles (Lưu Năm) */}
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#2980B9] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      LƯU
                      <br />
                      NĂM
                    </span>
                    <div className="w-5 h-[2px] bg-white my-2 rounded-full opacity-50"></div>
                  </div>

                  <div
                    ref={liuNianRef}
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-stretch w-full">
                      {liuNianYears.map((item, idx) => {
                        const currentYear = item.year;
                        const g = item.g;
                        const z = item.z;
                        const ttGan = item.ttGan;
                        const ttZhi = item.ttZhi;
                        const bgClass = getInteractionBgClass(g, z, pillars);
                        const txtClass = getInteractionTextClass(g, z, pillars);
                        const isSelected = selectedLiuNian === currentYear;
                        const isNow = new Date().getFullYear() === currentYear;

                        return (
                          <div
                            key={currentYear}
                            data-year={currentYear}
                            onClick={() => {
                              setSelectedLiuNian(currentYear);
                              setSelectedMonthIdx(0);
                              setSelectedDayIdx(0);
                            }}
                            className={`flex flex-col items-center justify-between border-r border-slate-200 w-[8.333333%] shrink-0 py-1.5 sm:py-3 cursor-pointer transition-all ${
                              bgClass ||
                              (isSelected ? "bg-blue-50" : "bg-white")
                            } ${isSelected ? "ring-2 ring-inset ring-blue-500/30" : ""} hover:opacity-80`}
                          >
                            <div className="flex flex-col items-center w-full">
                              <span
                                className={`text-[6px] sm:text-[7px] font-black tracking-tight mb-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClass}`}
                              >
                                {t(ttGan)}
                              </span>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{
                                  color: ELEMENT_COLORS[GAN_INFO[g]?.element],
                                }}
                              >
                                {t(g)}
                              </div>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 mt-0.5"
                                style={{
                                  color: ELEMENT_COLORS[ZHI_INFO[z]?.element],
                                }}
                              >
                                {t(z)}
                              </div>
                              <span
                                className={`text-[6px] sm:text-[7px] font-black tracking-tight mt-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClass}`}
                              >
                                {t(ttZhi)}
                              </span>
                            </div>
                            <div
                              className={`text-[9px] sm:text-[10px] font-mono mt-2 font-black ${isSelected ? "text-blue-800" : "text-slate-400"}`}
                            >
                              {currentYear}
                              {isNow && (
                                <div className="mt-0.5 w-1 h-1 bg-red-400 mx-auto rounded-full"></div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Monthly Cycles (Lưu Tháng) */}
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#D35400] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      LƯU
                      <br />
                      THÁNG
                    </span>
                    <div className="w-5 h-[2px] bg-white my-2 rounded-full opacity-50"></div>
                    <span className="text-[8px] font-bold opacity-70">
                      ({selectedLiuNian})
                    </span>
                  </div>

                  <div
                    ref={liuThangRef}
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-center w-full">
                      {baziMonths.map((item, i) => {
                        const monthGan = item.gan;
                        const monthZhi = item.zhi;
                        const ttGan = getThapThan(dayGan, monthGan);
                        const ttZhi = getThapThan(
                          dayGan,
                          TANG_DON[monthZhi]?.[0] || "",
                        );
                        const bgClass = getInteractionBgClass(
                          monthGan,
                          monthZhi,
                          pillars,
                        );
                        const txtClass = getInteractionTextClass(
                          monthGan,
                          monthZhi,
                          pillars,
                        );
                        const isSelectedMonth = selectedMonthIdx === i;

                        return (
                          <div
                            key={i}
                            onClick={() => {
                              setSelectedMonthIdx(i);
                              setSelectedDayIdx(0);
                            }}
                            className={`flex flex-col items-center justify-between border-r border-slate-200 w-[8.333333%] shrink-0 py-1.5 sm:py-3 cursor-pointer transition-all ${
                              bgClass ||
                              (isSelectedMonth ? "bg-amber-50" : "bg-white")
                            } ${isSelectedMonth ? "ring-2 ring-inset ring-amber-500/30" : ""} hover:opacity-80`}
                          >
                            <div className="flex flex-col items-center w-full">
                              <span
                                className={`text-[6px] sm:text-[7px] font-black tracking-tight mb-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClass}`}
                              >
                                {t(ttGan)}
                              </span>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                style={{
                                  color:
                                    ELEMENT_COLORS[GAN_INFO[monthGan]?.element],
                                }}
                              >
                                {t(monthGan)}
                              </div>
                              <div
                                className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 mt-0.5"
                                style={{
                                  color:
                                    ELEMENT_COLORS[ZHI_INFO[monthZhi]?.element],
                                }}
                              >
                                {t(monthZhi)}
                              </div>
                              <span
                                className={`text-[6px] sm:text-[7px] font-black tracking-tight mt-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClass}`}
                              >
                                {t(ttZhi)}
                              </span>
                            </div>
                            <div
                              className={`text-[8px] sm:text-[9px] font-mono font-black mt-2 tabular-nums uppercase ${isSelectedMonth ? "text-amber-800" : "text-slate-400"}`}
                            >
                              T.{i + 1}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Daily Cycles (Lưu Ngày) */}
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#8E44AD] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      LƯU
                      <br />
                      NGÀY
                    </span>
                    <div className="w-5 h-[2px] bg-white my-2 rounded-full opacity-50"></div>
                    <span className="text-[8px] font-bold opacity-70">
                      ({selectedMonthIdx + 1})
                    </span>
                  </div>

                  <div
                    ref={liuNgayRef}
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-center w-full">
                      {(() => {
                        const selectedMonthObj = baziMonths[selectedMonthIdx];
                        if (!selectedMonthObj) return null;

                        return selectedMonthObj.days.map((solarDay, idx) => {
                          const lDay = solarDay.getLunar();
                          const ec = lDay.getEightChar(2);
                          const dGanStr = translateGanZhi(ec.getDayGan());
                          const dZhiStr = translateGanZhi(ec.getDayZhi());

                          const tGan = getThapThan(dayGan, dGanStr);
                          const tZhi = getThapThan(
                            dayGan,
                            TANG_DON[dZhiStr]?.[0] || "",
                          );
                          const bgClassForDay = getInteractionBgClass(
                            dGanStr,
                            dZhiStr,
                            pillars,
                          );
                          const txtClassForDay = getInteractionTextClass(
                            dGanStr,
                            dZhiStr,
                            pillars,
                          );
                          const isSelectedDay = selectedDayIdx === idx;

                          return (
                            <div
                              key={idx}
                              onClick={() => setSelectedDayIdx(idx)}
                              className={`flex flex-col items-center justify-between border-r border-slate-200 w-[8.333333%] shrink-0 py-1.5 sm:py-3 cursor-pointer transition-all ${
                                bgClassForDay ||
                                (isSelectedDay ? "bg-purple-50" : "bg-white")
                              } ${isSelectedDay ? "ring-2 ring-inset ring-purple-500/30" : ""} hover:opacity-80`}
                            >
                              <div className="flex flex-col items-center w-full">
                                <span
                                  className={`text-[6px] sm:text-[7px] font-black tracking-tight mb-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClassForDay}`}
                                >
                                  {t(tGan)}
                                </span>
                                <div
                                  className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[
                                        GAN_INFO[dGanStr]?.element
                                      ],
                                  }}
                                >
                                  {t(dGanStr)}
                                </div>
                                <div
                                  className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 mt-0.5"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[
                                        ZHI_INFO[dZhiStr]?.element
                                      ],
                                  }}
                                >
                                  {t(dZhiStr)}
                                </div>
                                <span
                                  className={`text-[6px] sm:text-[7px] font-black tracking-tight mt-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClassForDay}`}
                                >
                                  {t(tZhi)}
                                </span>
                              </div>
                              <div
                                className={`text-[8px] sm:text-[9px] font-mono font-bold mt-2 tabular-nums text-center ${isSelectedDay ? "text-purple-800" : "text-slate-400"}`}
                              >
                                {solarDay.getDay()}/{solarDay.getMonth()}
                                <div className="text-[7.5px] font-black opacity-60">
                                  AL:{lDay.getDay()}
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>

                {/* Hourly Cycles (Lưu Giờ) */}
                <div className="flex border-b border-slate-300 overflow-hidden bg-white">
                  <div className="flex flex-col items-center justify-center bg-[#16A085] text-white min-w-[44px] max-w-[44px] sm:min-w-[50px] sm:max-w-[50px] md:min-w-[56px] md:max-w-[56px] lg:min-w-[65px] lg:max-w-[65px] shrink-0 px-1 sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)] py-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-center leading-tight">
                      LƯU
                      <br />
                      GIỜ
                    </span>
                    <div className="w-5 h-[2px] bg-white my-2 rounded-full opacity-50"></div>
                  </div>

                  <div
                    className="flex overflow-x-auto scroll-smooth select-none hide-scrollbar flex-1"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                  >
                    <div className="flex items-center w-full">
                      {(() => {
                        const selectedMonthObj = baziMonths[selectedMonthIdx];
                        if (!selectedMonthObj) return null;
                        const solarDay =
                          selectedMonthObj.days[selectedDayIdx] ||
                          selectedMonthObj.days[0];
                        if (!solarDay) return null;

                        const hours = [
                          { h: 0, name: "Tý", range: "23-1" },
                          { h: 2, name: "Sửu", range: "1-3" },
                          { h: 4, name: "Dần", range: "3-5" },
                          { h: 6, name: "Mão", range: "5-7" },
                          { h: 8, name: "Thìn", range: "7-9" },
                          { h: 10, name: "Tị", range: "9-11" },
                          { h: 12, name: "Ngọ", range: "11-13" },
                          { h: 14, name: "Mùi", range: "13-15" },
                          { h: 16, name: "Thân", range: "15-17" },
                          { h: 18, name: "Dậu", range: "17-19" },
                          { h: 20, name: "Tuất", range: "19-21" },
                          { h: 22, name: "Hợi", range: "21-23" },
                        ];

                        return hours.map((hourObj, idx) => {
                          const sHour = Solar.fromYmdHms(
                            solarDay.getYear(),
                            solarDay.getMonth(),
                            solarDay.getDay(),
                            hourObj.h,
                            0,
                            0,
                          );
                          const lDateForHour = sHour.getLunar();
                          const ec = lDateForHour.getEightChar(2);
                          const hGanStr = translateGanZhi(ec.getTimeGan());
                          const hZhiStr = translateGanZhi(ec.getTimeZhi());

                          const tGan = getThapThan(dayGan, hGanStr);
                          const tZhi = getThapThan(
                            dayGan,
                            TANG_DON[hZhiStr]?.[0] || "",
                          );
                          const bgClassForHour = getInteractionBgClass(
                            hGanStr,
                            hZhiStr,
                            pillars,
                          );
                          const txtClassForHour = getInteractionTextClass(
                            hGanStr,
                            hZhiStr,
                            pillars,
                          );
                          const isSelectedHour = selectedHourIdx === idx;

                          const currentLunar = sHour.getLunar();
                          const nextJie = currentLunar.getNextJieQi();
                          const nextJieSolar = nextJie.getSolar();
                          const isTransitionInHour =
                            nextJieSolar.getYear() === solarDay.getYear() &&
                            nextJieSolar.getMonth() === solarDay.getMonth() &&
                            nextJieSolar.getDay() === solarDay.getDay() &&
                            nextJieSolar.getHour() >= hourObj.h &&
                            nextJieSolar.getHour() < hourObj.h + 2;

                          return (
                            <div
                              key={idx}
                              onClick={() => setSelectedHourIdx(idx)}
                              className={`flex flex-col items-center justify-between border-r border-slate-200 w-[8.333333%] shrink-0 py-1.5 sm:py-3 cursor-pointer transition-all ${
                                bgClassForHour ||
                                (isSelectedHour ? "bg-teal-50" : "bg-white")
                              } ${isSelectedHour ? "ring-2 ring-inset ring-teal-500/30" : ""} hover:opacity-80 relative`}
                            >
                              <div className="flex flex-col items-center w-full">
                                <span
                                  className={`text-[6px] sm:text-[7px] font-black tracking-tight mb-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClassForHour}`}
                                >
                                  {t(tGan)}
                                </span>
                                <div
                                  className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[
                                        GAN_INFO[hGanStr]?.element
                                      ],
                                  }}
                                >
                                  {t(hGanStr)}
                                </div>
                                <div
                                  className="text-[9px] sm:text-[11px] md:text-[13px] lg:text-[15px] font-black tracking-tighter sm:tracking-normal leading-tight whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 mt-0.5"
                                  style={{
                                    color:
                                      ELEMENT_COLORS[
                                        ZHI_INFO[hZhiStr]?.element
                                      ],
                                  }}
                                >
                                  {t(hZhiStr)}
                                </div>
                                <span
                                  className={`text-[6px] sm:text-[7px] font-black tracking-tight mt-0.5 whitespace-nowrap text-center text-clip overflow-hidden w-full px-0.5 ${txtClassForHour}`}
                                >
                                  {t(tZhi)}
                                </span>
                              </div>
                              <div
                                className={`text-[8px] sm:text-[9px] font-mono font-black mt-2 tabular-nums uppercase flex flex-col items-center ${isSelectedHour ? "text-teal-800" : "text-slate-400"}`}
                              >
                                {t(hZhiStr)}
                                <div className="text-[5px] opacity-60 lowercase font-bold">
                                  {hourObj.range}
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>

                {/* Footer Sections */}
                <div className="grid grid-cols-4">
                  <div className="col-span-1 border-r border-gray-300">
                    <div className="grid grid-cols-2 border-b border-gray-300">
                      <div className="p-2 bg-blue-50 font-bold text-[9px] text-blue-800 border-r border-gray-300">
                        {t("bazi.thaiNguyen")}
                      </div>
                      <div className="p-2 text-xs font-bold text-center">
                        {t(thaiNguyen)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 border-b border-gray-300">
                      <div className="p-2 bg-blue-50 font-bold text-[9px] text-blue-800 border-r border-gray-300">
                        {t("bazi.nienKhong")}
                      </div>
                      <div className="p-2 text-xs font-bold text-center">
                        {t(nienKhong)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 border-b border-gray-300">
                      <div className="p-2 bg-blue-50 font-bold text-[9px] text-blue-800 border-r border-gray-300">
                        {t("bazi.nhatKhong")}
                      </div>
                      <div className="p-2 text-xs font-bold text-center">
                        {t(nhatKhong)}
                      </div>
                    </div>
                  </div>
                  <div className="col-span-3">
                    <div className="p-2 bg-blue-50 font-bold text-[10px] text-blue-800 border-b border-gray-300 text-center">
                      {t("bazi.thanSatNguyenCuc")}
                    </div>
                    <div className="grid grid-cols-4 h-full">
                      {pillars.map((p, i) => {
                        const key =
                          i === 0
                            ? "year"
                            : i === 1
                              ? "month"
                              : i === 2
                                ? "day"
                                : "hour";
                        return (
                          <div
                            key={i}
                            className="p-2 border-r border-gray-300 flex flex-col items-center gap-1"
                          >
                            <div className="text-[9px] text-gray-400 uppercase">
                              {t(
                                `bazi.${i === 0 ? "nienThan" : i === 1 ? "nguyetThan" : i === 2 ? "nhatThan" : "thoiThan"}`,
                              )}
                            </div>
                            <div className="flex flex-col gap-1">
                              {(commonShenSha[key] || []).map((s, idx) => (
                                <span
                                  key={idx}
                                  className="text-[10px] font-bold text-gray-700"
                                >
                                  {t(s)}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Tương Tác Nguyên Cục & Cấu Trúc Tứ Trụ (Hỗ trợ tra cứu nhanh Tử Bình & Manh Phái) */}
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 flex items-center justify-between">
                    <span>Tương Tác Can Chi &amp; Mộ Khố Nguyên Cục</span>
                    <span className="text-[9px] font-bold text-slate-400 normal-case tracking-normal">
                      Dương/Táo: {natalInter.yangDryCount} · Âm/Thấp: {natalInter.yinWetCount}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[10px] sm:text-[11px]">
                    <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-lg p-2">
                      <div className="font-black text-emerald-800 uppercase text-[9px] mb-0.5">Hợp Cục (Can · Lục · Tam · Ám · Tự)</div>
                      <div className="text-slate-700 leading-snug">
                        {[
                          ...natalInter.stemCombines.map((s) => `Can Hợp: ${s}`),
                          ...natalInter.branchSixCombines.map((s) => `Lục Hợp: ${s}`),
                          ...natalInter.branchHalfOrTriCombines,
                          ...natalInter.branchHiddenCombines.map((s) => `Ám Hợp: ${s}`),
                          ...natalInter.pillarSelfCombines.map((s) => `Tự Hợp: ${s}`),
                        ].join(" · ") || "Không có hợp cục nổi bật"}
                      </div>
                    </div>
                    <div className="bg-rose-50/60 border border-rose-200/70 rounded-lg p-2">
                      <div className="font-black text-rose-800 uppercase text-[9px] mb-0.5">Xung · Xuyên (Hại) · Hình · Phá</div>
                      <div className="text-slate-700 leading-snug">
                        {[
                          ...natalInter.branchClashes.map((s) => `Lục Xung: ${s}`),
                          ...natalInter.branchHarms.map((s) => `Tương Xuyên: ${s}`),
                          ...natalInter.branchPunishments,
                          ...natalInter.branchBreaks.map((s) => `Lục Phá: ${s}`),
                        ].join(" · ") || "Nguyên cục yên ổn, không xung xuyên hình phá"}
                      </div>
                    </div>
                    <div className="bg-amber-50/60 border border-amber-200/70 rounded-lg p-2">
                      <div className="font-black text-amber-800 uppercase text-[9px] mb-0.5">Tứ Mộ Khố &amp; Lộc Thần / Dương Nhẫn</div>
                      <div className="text-slate-700 leading-snug">
                        {[
                          natalInter.moKhoPositions.length > 0 ? `Mộ Khố: ${natalInter.moKhoPositions.join(", ")}` : "Không có Mộ Khố",
                          natalInter.locPositions.length > 0 ? `Lộc: ${natalInter.locPositions.join(", ")}` : "",
                          natalInter.duongNhanPositions.length > 0 ? `Dương Nhẫn: ${natalInter.duongNhanPositions.join(", ")}` : "",
                        ].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Five Elements Chart */}
                <FiveElementsChart
                  pillars={pillars}
                  dayMasterElement={GAN_INFO[dayGan]?.element || ""}
                  gender={gender}
                />
              </div>
            );
          };

          return (
            <div className="flex-1 min-w-0">
              {renderChartContent()}

              {/* 2 PHẦN BẢNG TRUYỀN THỐNG (DỰ ĐOÁN THEO TỨ TRỤ & ĐẠI VẬN - LƯU NIÊN - TIỂU VẬN - HÌNH XUNG PHÁ) */}
              {traditionalData && (
                <>
                  <TraditionalTuTruSheet data={traditionalData} />
                  <TraditionalDaVanTable data={traditionalData} />
                </>
              )}
            </div>
          );
        })()}
      </main>

      {showProfileList && (
        <ProfileListModal
          onClose={() => setShowProfileList(false)}
          savedProfiles={savedProfiles}
          onLoadProfile={loadProfile}
          onDeleteProfile={deleteProfile}
          onImportProfiles={handleImportProfiles}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <TuTruAppContent />
    </LanguageProvider>
  );
}
