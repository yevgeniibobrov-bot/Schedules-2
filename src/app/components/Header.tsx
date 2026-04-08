import { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Send,
  AlertCircle,
  AlertTriangle,
  X,
  Check,
  Edit3,
  CheckCircle2,
  RotateCcw,
  User,
  Maximize2,
  Minimize2,
  Filter,
  BarChart3,
  TrendingUp,
  ClipboardList,
  RefreshCw,
} from "lucide-react";

import type { Department, DeptScheduleStatus } from "./WeeklyTable";
import { ValidationModal } from "./ValidationModal";

// ── Schedule lifecycle types ────────────────────────────────────────────

export type ScheduleStatus = "draft" | "published";

export interface ValidationProblem {
  id: string;
  severity: "error" | "warning";
  employeeName: string;
  employeeId: string;
  day: string;
  description: string;
  deptId?: string;
}

interface HeaderProps {
  department: string;
  weekLabel: string;
  viewMode: "week" | "day";
  planFact: "plan" | "fact";
  errorCount: number;
  /** Currently focused sub-unit name (null = department-level) */
  focusedSubUnit?: string | null;
  /** Whether the issues-only filter is active */
  issuesFilterActive?: boolean;
  /** All departments for department filter */
  departments?: Department[];
  /** Currently focused department id */
  focusedDeptId?: string | null;
  onViewModeChange: (mode: "week" | "day") => void;
  onPlanFactChange: (mode: "plan" | "fact") => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  onIssuesFilterToggle?: () => void;
  /** Whether the current view is the "today" week */
  isCurrentWeek?: boolean;
  /** Whether prev navigation is available */
  canGoPrev?: boolean;
  /** Whether next navigation is available */
  canGoNext?: boolean;
  onFocusedDeptChange?: (deptId: string | null) => void;
  /** Current schedule lifecycle status */
  scheduleStatus?: ScheduleStatus;
  /** Callback to change schedule status */
  onScheduleStatusChange?: (status: ScheduleStatus) => void;
  /** Validation problems for the schedule */
  validationProblems?: ValidationProblem[];
  /** Callback when a problem is clicked in the validation modal */
  onProblemClick?: (problem: ValidationProblem) => void;
  /** Whether focus mode is active */
  isFocusMode?: boolean;
  /** Toggle focus mode */
  onFocusModeToggle?: () => void;
  /** Whether showing fact mode (for summary metrics) */
  isFact?: boolean;
  /** Optional refresh callback — triggers re-fetch of metrics */
  onRefresh?: () => void;
  /** Change a specific dept's schedule status (used in Всі відділи action-flow) */
  onDeptStatusChange?: (deptId: string, status: DeptScheduleStatus) => void;
}

export function Header({
  department,
  weekLabel,
  viewMode,
  planFact,
  errorCount,
  focusedSubUnit = null,
  issuesFilterActive = false,
  departments = [],
  focusedDeptId = null,
  isCurrentWeek = true,
  canGoPrev = true,
  canGoNext = true,
  onViewModeChange,
  onPlanFactChange,
  onPrevWeek,
  onNextWeek,
  onToday,
  onIssuesFilterToggle,
  onFocusedDeptChange,
  scheduleStatus,
  onScheduleStatusChange,
  validationProblems,
  onProblemClick,
  isFocusMode = false,
  onFocusModeToggle,
  isFact = false,
  onRefresh,
  onDeptStatusChange,
}: HeaderProps) {
  const [deptDropdownOpen, setDeptDropdownOpen] = useState(false);
  const deptDropdownRef = useRef<HTMLDivElement>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarText, setSnackbarText] = useState("Розклад успішно опубліковано.");

  // ── Dept action-flow (Всі відділи mode) ─────────────────────────────
  const [showDeptSendPopover, setShowDeptSendPopover] = useState(false);
  const [showDeptActionModal, setShowDeptActionModal] = useState(false);
  const [pendingSendDeptId, setPendingSendDeptId] = useState<string | null>(null);
  const sendButtonRef = useRef<HTMLButtonElement>(null);
  const sendPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (deptDropdownRef.current && !deptDropdownRef.current.contains(e.target as Node)) {
        setDeptDropdownOpen(false);
      }
    }
    if (deptDropdownOpen) {
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }
  }, [deptDropdownOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        sendPopoverRef.current && !sendPopoverRef.current.contains(e.target as Node) &&
        sendButtonRef.current && !sendButtonRef.current.contains(e.target as Node)
      ) {
        setShowDeptSendPopover(false);
      }
    }
    if (showDeptSendPopover) {
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }
  }, [showDeptSendPopover]);

  // Auto-dismiss snackbar after 3.5 seconds
  useEffect(() => {
    if (!showSnackbar) return;
    const timer = setTimeout(() => setShowSnackbar(false), 3500);
    return () => clearTimeout(timer);
  }, [showSnackbar]);

  const handlePublishConfirm = () => {
    setShowPublishModal(false);
    onScheduleStatusChange?.("published");
    setSnackbarText("Графік опубліковано.");
    setShowSnackbar(true);
  };

  // Lifecycle-aware publish click
  const status = scheduleStatus ?? "draft";
  const problems = validationProblems ?? [];
  const errorProblems = problems.filter(p => p.severity === "error");
  const warningProblems = problems.filter(p => p.severity === "warning");
  const hasErrors = errorProblems.length > 0;
  const hasWarnings = warningProblems.length > 0;
  const hasIssues = hasErrors || hasWarnings;

  // Problems scoped to a specific dept during "Всі відділи" send-flow
  const modalProblems = pendingSendDeptId
    ? problems.filter(p => !p.deptId || p.deptId === pendingSendDeptId)
    : problems;

  const handlePublishClick = () => {
    if (status === "draft") {
      if (hasIssues) {
        setShowValidationModal(true);
      } else {
        onScheduleStatusChange?.("published");
        setSnackbarText("Графік опубліковано.");
        setShowSnackbar(true);
      }
    }
  };

  const handleValidationPublish = () => {
    setShowValidationModal(false);
    if (pendingSendDeptId) {
      onDeptStatusChange?.(pendingSendDeptId, "pending");
      const deptName = departments.find(d => d.id === pendingSendDeptId)?.name ?? "";
      setSnackbarText(`Графік відправлено на затвердження${deptName ? ` (${deptName})` : ""} (з попередженнями).`);
      setPendingSendDeptId(null);
    } else {
      onScheduleStatusChange?.("published");
      setSnackbarText("Графік опубліковано (з попередженнями).");
    }
    setShowSnackbar(true);
  };

  const handleReturnToDraft = () => {
    onScheduleStatusChange?.("draft");
    setSnackbarText("Графік повернуто до чернетки.");
    setShowSnackbar(true);
  };

  // ── Dept-level actions (Всі відділи mode) ────────────────────────────
  // "send" → validate then set pending; "approve" → set approved; "return" → set draft
  const handleDeptSend = (deptId: string) => {
    setShowDeptSendPopover(false);
    const deptProblems = problems.filter(p => !p.deptId || p.deptId === deptId);
    if (deptProblems.length > 0) {
      setPendingSendDeptId(deptId);
      setShowValidationModal(true);
    } else {
      onDeptStatusChange?.(deptId, "pending");
      const deptName = departments.find(d => d.id === deptId)?.name ?? "";
      setSnackbarText(`Графік відправлено на затвердження${deptName ? ` (${deptName})` : ""}.`);
      setShowSnackbar(true);
    }
  };

  // Called when a department row is clicked in the chooser popover
  const handleDeptRowClick = (deptId: string) => {
    setShowDeptSendPopover(false);
    const ds = departments.find(d => d.id === deptId)?.scheduleStatus;
    if (!ds || ds === "draft" || ds === "revised") {
      // draft/revised → run the existing validation/send flow
      handleDeptSend(deptId);
    } else {
      // pending/approved → open the dept action modal
      setPendingSendDeptId(deptId);
      setShowDeptActionModal(true);
    }
  };

  const handleDeptActionsClick = () => {
    setShowDeptSendPopover(prev => !prev);
  };

  // Group problems by employee
  const groupedProblems = problems.reduce<Record<string, ValidationProblem[]>>((acc, p) => {
    const key = p.employeeId || "__general__";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  // Status indicator config
  const STATUS_CONFIG: Record<ScheduleStatus, { icon: typeof Edit3; label: string; desc: string; color: string; bg: string }> = {
    draft: { icon: Edit3, label: "Чернетка", desc: "Графік редагується", color: "var(--muted-foreground)", bg: "var(--muted)" },
    published: { icon: CheckCircle2, label: "Опубліковано", desc: "Графік доступний працівникам", color: "var(--chart-2)", bg: "var(--success-alpha-10)" },
  };
  const statusCfg = STATUS_CONFIG[status];
  const StatusIcon = statusCfg.icon;

  // Aggregated dept approval progress (shown only in "Всі відділи" mode)
  const deptApprovalSummary = !focusedDeptId && departments.length > 0 ? (() => {
    const approvedCount = departments.filter(d => d.scheduleStatus === "approved").length;
    return { approved: approvedCount, total: departments.length };
  })() : null;

  // ── Summary metrics (merged from ScheduleSummaryBar) ──────────────────
  const summaryMetrics = (() => {
    if (focusedDeptId) return null; // dept-level coverage shown in dept header
    const metricDepts = departments;
    let totalForecast = 0;
    let totalScheduled = 0;
    let exchangeCount = 0;
    for (const dept of metricDepts) {
      const rc = dept.resourceControl;
      if (rc) {
        const focusedSu = focusedSubUnit
          ? rc.subUnits.find((su) => su.name === focusedSubUnit)
          : null;
        const daily = focusedSu ? focusedSu.daily : rc.daily;
        for (const d of daily) {
          totalForecast += d.forecast;
          totalScheduled += isFact ? (d.actual ?? d.scheduled) : d.scheduled;
        }
      }
      if (!isFact) {
        exchangeCount += dept.openShifts.filter(
          (os) => os.shift.exchangeStatus === "on-exchange"
        ).length;
      }
    }
    const gap = totalScheduled - totalForecast;
    return { totalForecast, totalScheduled, gap, exchangeCount };
  })();

  return (
    <div className="contents">
    <header
      className="flex flex-col bg-[var(--card)]"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      {/* ── Row 1: Scope + Navigation + Primary Actions ── */}
      <div
        className="flex items-center gap-3 px-4"
        style={{ minHeight: 44, paddingTop: 8, paddingBottom: 8 }}
      >
      {/* 1. Department dropdown */}
      <div className="relative" ref={deptDropdownRef}>
        <button
          onClick={() => setDeptDropdownOpen(!deptDropdownOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--input-background)] hover:bg-[var(--muted)] transition-colors"
        >
          <span style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-weight-medium)",
            color: "var(--foreground)",
            whiteSpace: "nowrap",
          }}>
            {focusedDeptId
              ? departments.find(d => d.id === focusedDeptId)?.name ?? "Всі відділи"
              : "Всі відділи"}
          </span>
          <ChevronDown size={14} style={{ color: "var(--muted-foreground)" }} />
        </button>

        {/* Dropdown menu */}
        {deptDropdownOpen && (
          <div
            className="absolute top-full left-0 mt-1 z-50 w-[220px] rounded-[var(--radius)] border border-[var(--border)] overflow-hidden"
            style={{
              backgroundColor: "var(--popover)",
              boxShadow: "var(--elevation-md)",
            }}
          >
            <div className="max-h-[280px] overflow-y-auto">
              {/* "Всі відділи" option */}
              <button
                className="flex items-center gap-2 w-full px-3 py-2 hover:bg-[var(--muted)] transition-colors"
                style={{
                  backgroundColor: !focusedDeptId ? "var(--primary-alpha-6)" : undefined,
                }}
                onClick={() => {
                  onFocusedDeptChange?.(null);
                  setDeptDropdownOpen(false);
                }}
              >
                <span
                  className="flex-1 text-left"
                  style={{
                    fontSize: "var(--text-sm)",
                    fontWeight: !focusedDeptId ? "var(--font-weight-semibold)" : "var(--font-weight-normal)",
                    color: !focusedDeptId ? "var(--primary)" : "var(--foreground)",
                  }}
                >
                  Всі відділи
                </span>
                {!focusedDeptId && <Check size={14} style={{ color: "var(--primary)" }} />}
              </button>

              {/* Individual departments */}
              {departments.map((dept) => {
                const isActive = focusedDeptId === dept.id;
                return (
                  <button
                    key={dept.id}
                    className="flex items-center gap-2 w-full px-3 py-2 hover:bg-[var(--muted)] transition-colors"
                    style={{
                      backgroundColor: isActive ? "var(--primary-alpha-6)" : undefined,
                    }}
                    onClick={() => {
                      onFocusedDeptChange?.(isActive ? null : dept.id);
                      setDeptDropdownOpen(false);
                    }}
                  >
                    <span
                      className="flex-1 text-left truncate"
                      style={{
                        fontSize: "var(--text-sm)",
                        fontWeight: isActive ? "var(--font-weight-semibold)" : "var(--font-weight-normal)",
                        color: isActive ? "var(--primary)" : "var(--foreground)",
                      }}
                    >
                      {dept.name}
                    </span>
                    {isActive && <Check size={14} style={{ color: "var(--primary)" }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-[var(--border)]" />

      {/* 3. Today button — highlighted when navigated away from current week */}
      <button
        onClick={onToday}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] border transition-colors"
        style={{
          borderColor: isCurrentWeek ? "var(--border)" : "var(--primary)",
          backgroundColor: isCurrentWeek ? "var(--input-background)" : "var(--primary-alpha-8)",
        }}
      >
        <span style={{
          fontSize: "var(--text-sm)",
          fontWeight: "var(--font-weight-medium)",
          color: isCurrentWeek ? "var(--foreground)" : "var(--primary)",
        }}>
          Сьогодні
        </span>
      </button>

      {/* Week navigation */}
      <div className="flex items-center gap-1">
        <button
          onClick={onPrevWeek}
          disabled={!canGoPrev}
          className="p-1 rounded-[var(--radius-sm)] hover:bg-[var(--muted)] transition-colors disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronLeft size={18} style={{ color: "var(--muted-foreground)" }} />
        </button>
        <span
          className="min-w-[180px] text-center select-none"
          style={{ fontSize: "var(--text-base)", fontWeight: "var(--font-weight-semibold)", color: "var(--foreground)" }}
        >
          {weekLabel}
        </span>
        <button
          onClick={onNextWeek}
          disabled={!canGoNext}
          className="p-1 rounded-[var(--radius-sm)] hover:bg-[var(--muted)] transition-colors disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronRight size={18} style={{ color: "var(--muted-foreground)" }} />
        </button>
      </div>

      {/* 5. Plan / Fact toggle — hidden for now */}

      {/* Spacer */}
      <div className="flex-1" />

      {/* 7 + 8. Right-side actions — mode-specific */}
      {focusedDeptId ? (
        /* ── Single-department mode: status + lifecycle actions + refresh ── */
        <>
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius)]"
            style={{ backgroundColor: statusCfg.bg }}
            title={statusCfg.desc}
          >
            <StatusIcon size={14} style={{ color: statusCfg.color }} />
            <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)" as any, color: statusCfg.color }}>
              {statusCfg.label}
            </span>
          </div>
          {status === "draft" && (
            <button
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-[var(--radius)] hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "var(--foreground)" }}
              onClick={handlePublishClick}
            >
              <Send size={14} style={{ color: "var(--background)" }} />
              <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)" as any, color: "var(--background)" }}>
                Відправити
              </span>
            </button>
          )}
          {status === "published" && (
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--input-background)] hover:bg-[var(--muted)] transition-colors"
              onClick={handleReturnToDraft}
            >
              <RotateCcw size={14} style={{ color: "var(--muted-foreground)" }} />
              <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-medium)" as any, color: "var(--foreground)" }}>
                Повернути до чернетки
              </span>
            </button>
          )}
        </>
      ) : (
        /* ── Всі відділи mode: dept chooser ── */
        departments.length > 0 ? (
          <div className="relative">
            <button
              ref={sendButtonRef}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--input-background)] hover:bg-[var(--muted)] transition-colors"
              onClick={handleDeptActionsClick}
            >
              <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-medium)" as any, color: "var(--foreground)" }}>
                Дії по відділах
              </span>
              <ChevronDown
                size={14}
                style={{
                  color: "var(--muted-foreground)",
                  transform: showDeptSendPopover ? "rotate(180deg)" : "none",
                  transition: "transform 0.15s",
                }}
              />
            </button>

            {/* Dept chooser popover */}
            {showDeptSendPopover && (
              <div
                ref={sendPopoverRef}
                className="absolute top-full right-0 mt-1.5 z-50 rounded-[var(--radius)] border border-[var(--border)]"
                style={{
                  backgroundColor: "var(--popover)",
                  boxShadow: "var(--elevation-md)",
                  minWidth: 240,
                }}
              >
                {/* Popover header */}
                <div
                  className="px-3 py-2"
                  style={{ borderBottom: "1px solid var(--border)" }}
                >
                  <span style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: "var(--font-weight-medium)" as any,
                    color: "var(--muted-foreground)",
                  }}>
                    Виберіть відділ для дії
                  </span>
                </div>

                {/* Dept list — name + status, no action buttons */}
                <div className="max-h-[260px] overflow-y-auto py-1">
                  {departments.map((dept, i) => {
                    const ds = dept.scheduleStatus;
                    // Status label + pill style
                    const statusInfo: { label: string; color: string; bg: string } =
                      ds === "pending"  ? { label: "На затвердженні", color: "var(--chart-3)",         bg: "var(--warning-alpha-8)" } :
                      ds === "approved" ? { label: "Затверджено",     color: "var(--chart-2)",         bg: "var(--success-alpha-10)" } :
                      ds === "revised"  ? { label: "Переглянуто",     color: "var(--primary)",         bg: "var(--primary-alpha-8)" } :
                      /* draft / undefined */
                                         { label: "Чернетка",         color: "var(--muted-foreground)", bg: "var(--muted)" };

                    return (
                      <button
                        key={dept.id}
                        className="flex items-center gap-2 w-full px-3 py-2 hover:bg-[var(--muted)] transition-colors"
                        style={{
                          borderTop: i > 0 ? "1px solid var(--border)" : undefined,
                          border: "none",
                          backgroundColor: "transparent",
                          cursor: "pointer",
                          minHeight: 38,
                        }}
                        onClick={() => handleDeptRowClick(dept.id)}
                      >
                        <span
                          className="flex-1 text-left truncate"
                          style={{
                            fontSize: "var(--text-sm)",
                            fontWeight: "var(--font-weight-normal)" as any,
                            color: "var(--foreground)",
                          }}
                        >
                          {dept.name}
                        </span>
                        <span
                          className="flex-shrink-0 px-1.5 py-px rounded-full"
                          style={{
                            fontSize: "var(--text-2xs)",
                            fontWeight: "var(--font-weight-medium)" as any,
                            color: statusInfo.color,
                            backgroundColor: statusInfo.bg,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {statusInfo.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : null
      )}
      </div>

      {/* ── Row 2: Metrics + Secondary Tools ── */}
      <div
        className="flex items-center gap-3 px-4"
        style={{ minHeight: 36, paddingTop: 6, paddingBottom: 6 }}
      >
        {/* Summary metrics */}
        {summaryMetrics ? (
          <div className="flex items-center gap-4">
            {/* 1. План / Графік */}
            <div className="flex items-center gap-1.5" title="Заплановані та графік годин за тиждень">
              <BarChart3 size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
              <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-normal)", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                План / Графік
              </span>
              <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)", color: "var(--foreground)", whiteSpace: "nowrap" }}>
                {summaryMetrics.totalForecast}г / {summaryMetrics.totalScheduled}г
              </span>
            </div>
            {/* 2. Ефективність */}
            {summaryMetrics.totalForecast > 0 && (() => {
              const pct = Math.round((summaryMetrics.totalScheduled / summaryMetrics.totalForecast) * 100);
              return (
                <div className="flex items-center gap-1.5" title={`Ефективність ${pct}% — використані години від плану`}>
                  <TrendingUp size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-normal)", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                    Ефективність
                  </span>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)" as any, color: "var(--foreground)", whiteSpace: "nowrap" }}>
                    {pct}%
                  </span>
                </div>
              );
            })()}
            {/* 3. Затверджено X/Y відділів */}
            {deptApprovalSummary && (
              <div className="flex items-center gap-1.5" title={`Затверджено відділів: ${deptApprovalSummary.approved} з ${deptApprovalSummary.total}`}>
                <ClipboardList size={13} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
                <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-normal)", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                  Затверджено
                </span>
                <span style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)", color: "var(--foreground)", whiteSpace: "nowrap" }}>
                  {deptApprovalSummary.approved}/{deptApprovalSummary.total} відділів
                </span>
              </div>
            )}
          </div>
        ) : null}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Error badge — click opens validation modal */}
        {errorCount > 0 ? (
          <div className="flex items-center gap-0">
            <button
              className="flex items-center gap-1.5 px-2.5 py-1.5 transition-all"
              style={{
                backgroundColor: issuesFilterActive ? "var(--destructive)" : "var(--destructive-alpha-10)",
                cursor: "pointer",
                borderRadius: issuesFilterActive ? "var(--radius) 0 0 var(--radius)" : "var(--radius)",
              }}
              onClick={() => setShowValidationModal(true)}
              title="Перевірка графіку — помилки правил розкладу"
            >
              <AlertCircle size={14} style={{ color: issuesFilterActive ? "var(--destructive-foreground)" : "var(--destructive)" }} />
              <span style={{
                fontSize: "var(--text-xs)",
                fontWeight: "var(--font-weight-medium)",
                color: issuesFilterActive ? "var(--destructive-foreground)" : "var(--destructive)",
              }}>
                Помилки
              </span>
              <span style={{
                fontSize: "var(--text-sm)",
                fontWeight: "var(--font-weight-semibold)",
                color: issuesFilterActive ? "var(--destructive-foreground)" : "var(--destructive)",
                minWidth: 16,
                textAlign: "center",
              }}>
                {errorCount}
              </span>
            </button>
            {issuesFilterActive && (
              <button
                className="flex items-center self-stretch px-1.5 transition-colors hover:opacity-80"
                style={{
                  backgroundColor: "var(--destructive)",
                  borderRadius: "0 var(--radius) var(--radius) 0",
                  borderLeft: "1px solid rgba(255,255,255,0.2)",
                }}
                onClick={(e) => { e.stopPropagation(); onIssuesFilterToggle?.(); }}
                title="Вимкнути фільтр помилок"
              >
                <X size={13} style={{ color: "var(--destructive-foreground)" }} />
              </button>
            )}
          </div>
        ) : (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius)]"
            style={{
              backgroundColor: "var(--muted)",
              cursor: "default",
              opacity: 0.6,
            }}
            title="Усі правила дотримано"
          >
            <CheckCircle2 size={14} style={{ color: "var(--muted-foreground)" }} />
            <span style={{
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-weight-medium)",
              color: "var(--muted-foreground)",
            }}>
              Помилки
            </span>
            <span style={{
              fontSize: "var(--text-sm)",
              fontWeight: "var(--font-weight-semibold)",
              color: "var(--muted-foreground)",
            }}>
              0
            </span>
          </div>
        )}

        <button
          onClick={onRefresh}
          className="flex items-center justify-center p-1.5 rounded-[var(--radius)] transition-colors"
          style={{
            backgroundColor: "var(--input-background)",
            border: "1px solid color-mix(in srgb, var(--border) 72%, transparent)",
          }}
          title="Оновити"
          aria-label="Оновити"
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--muted)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "var(--input-background)";
          }}
        >
          <RefreshCw size={16} style={{ color: "var(--muted-foreground)" }} />
        </button>

        {/* Focus mode toggle */}
        {onFocusModeToggle && (
          <button
            onClick={onFocusModeToggle}
            className="flex items-center justify-center p-1.5 rounded-[var(--radius)] transition-colors"
            style={{
              backgroundColor: isFocusMode ? "var(--primary-alpha-10)" : "var(--input-background)",
              border: isFocusMode
                ? "1px solid var(--primary-alpha-25)"
                : "1px solid color-mix(in srgb, var(--border) 72%, transparent)",
            }}
            title={isFocusMode ? "Вийти з режиму фокусу (Esc)" : "Режим фокусу — приховати навігацію"}
            onMouseEnter={(e) => {
              if (!isFocusMode) e.currentTarget.style.backgroundColor = "var(--muted)";
            }}
            onMouseLeave={(e) => {
              if (!isFocusMode) e.currentTarget.style.backgroundColor = "var(--input-background)";
            }}
          >
            {isFocusMode ? (
              <Minimize2 size={16} style={{ color: "var(--primary)" }} />
            ) : (
              <Maximize2 size={16} style={{ color: "var(--muted-foreground)" }} />
            )}
          </button>
        )}
      </div>
    </header>

    {/* ── Publish Confirmation Modal ── */}
    {showPublishModal && (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center"
        style={{ backgroundColor: "var(--overlay)" }}
        onClick={() => setShowPublishModal(false)}
      >
        <div
          className="w-full max-w-[400px] mx-4 rounded-[var(--radius)] border border-[var(--border)]"
          style={{
            backgroundColor: "var(--card)",
            boxShadow: "var(--elevation-lg)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal header */}
          <div className="px-5 pt-5 pb-1">
            <span
              style={{
                fontSize: "var(--text-lg)",
                fontWeight: "var(--font-weight-semibold)",
                color: "var(--foreground)",
              }}
            >
              Відправити розклад?
            </span>
          </div>

          {/* Modal body */}
          <div className="px-5 py-3">
            <span
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: "var(--font-weight-normal)",
                color: "var(--muted-foreground)",
                lineHeight: 1.5,
              }}
            >
              Це зробить розклад видимим для працівників.
            </span>
          </div>

          {/* Modal actions */}
          <div className="flex items-center justify-end gap-2 px-5 pb-5 pt-2">
            <button
              className="px-4 py-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--input-background)] hover:bg-[var(--muted)] transition-colors"
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: "var(--font-weight-medium)",
                color: "var(--foreground)",
              }}
              onClick={() => setShowPublishModal(false)}
            >
              Скасувати
            </button>
            <button
              className="flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius)] bg-[var(--primary)] hover:opacity-90 transition-opacity"
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: "var(--font-weight-semibold)",
                color: "var(--primary-foreground)",
              }}
              onClick={handlePublishConfirm}
            >
              <Send size={14} style={{ color: "var(--primary-foreground)" }} />
              Відправити
            </button>
          </div>
        </div>
      </div>
    )}

    {/* ── Validation Modal ── */}
    {showValidationModal && (
      <ValidationModal
        problems={modalProblems}
        onClose={() => { setShowValidationModal(false); setPendingSendDeptId(null); }}
        onPublishAnyway={handleValidationPublish}
        onShowOnSchedule={() => {
          if (!issuesFilterActive) onIssuesFilterToggle?.();
          setShowValidationModal(false);
          setPendingSendDeptId(null);
        }}
        onProblemClick={(p) => {
          onProblemClick?.(p);
          if (!issuesFilterActive) onIssuesFilterToggle?.();
          setShowValidationModal(false);
          setPendingSendDeptId(null);
        }}
        {...(pendingSendDeptId ? {
          warningSubtitle: "Попередження не блокують відправку відділу",
          publishLabel: "Відправити на затвердження",
        } : {})}
      />
    )}

    {/* ── Dept Action Modal (pending / approved depts in Всі відділи mode) ── */}
    {showDeptActionModal && pendingSendDeptId && (() => {
      const dept = departments.find(d => d.id === pendingSendDeptId);
      if (!dept) return null;
      const ds = dept.scheduleStatus;
      const canApprove = ds === "pending";
      const canReturn  = ds === "pending" || ds === "approved";
      const statusLabel =
        ds === "pending"  ? "На затвердженні" :
        ds === "approved" ? "Затверджено" : ds ?? "Чернетка";
      const closeModal = () => { setShowDeptActionModal(false); setPendingSendDeptId(null); };
      return (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{ backgroundColor: "var(--overlay)" }}
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[400px] mx-4 rounded-[var(--radius)] border border-[var(--border)]"
            style={{ backgroundColor: "var(--card)", boxShadow: "var(--elevation-lg)" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between px-5 pt-5 pb-1">
              <div className="flex flex-col gap-1">
                <span style={{ fontSize: "var(--text-lg)", fontWeight: "var(--font-weight-semibold)" as any, color: "var(--foreground)" }}>
                  {dept.name}
                </span>
                <span style={{ fontSize: "var(--text-sm)", color: "var(--muted-foreground)" }}>
                  {statusLabel}
                </span>
              </div>
              <button
                className="p-1 rounded-[var(--radius-sm)] hover:bg-[var(--muted)] transition-colors flex-shrink-0"
                style={{ border: "none", backgroundColor: "transparent", cursor: "pointer" }}
                onClick={closeModal}
              >
                <X size={16} style={{ color: "var(--muted-foreground)" }} />
              </button>
            </div>
            {/* Actions footer */}
            <div className="flex items-center justify-end gap-2 px-5 pb-5 pt-4">
              <button
                className="px-3 py-2 rounded-[var(--radius)] hover:bg-[var(--muted)] transition-colors"
                style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-medium)" as any, color: "var(--muted-foreground)", border: "none", backgroundColor: "transparent", cursor: "pointer" }}
                onClick={closeModal}
              >
                Закрити
              </button>
              {canReturn && (
                <button
                  className="flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--input-background)] hover:bg-[var(--muted)] transition-colors"
                  style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-medium)" as any, color: "var(--foreground)", cursor: "pointer" }}
                  onClick={() => {
                    onDeptStatusChange?.(dept.id, "draft");
                    setSnackbarText(`Графік повернуто до чернетки (${dept.name}).`);
                    setShowSnackbar(true);
                    closeModal();
                  }}
                >
                  <RotateCcw size={13} style={{ color: "var(--muted-foreground)" }} />
                  Повернути до чернетки
                </button>
              )}
              {canApprove && (
                <button
                  className="flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius)] hover:opacity-90 transition-opacity"
                  style={{ fontSize: "var(--text-sm)", fontWeight: "var(--font-weight-semibold)" as any, color: "var(--background)", backgroundColor: "var(--foreground)", border: "none", cursor: "pointer" }}
                  onClick={() => {
                    onDeptStatusChange?.(dept.id, "approved");
                    setSnackbarText(`Графік затверджено (${dept.name}).`);
                    setShowSnackbar(true);
                    closeModal();
                  }}
                >
                  <Check size={13} style={{ color: "var(--background)" }} />
                  Затвердити
                </button>
              )}
            </div>
          </div>
        </div>
      );
    })()}

    {/* ── Snackbar notification ── */}
    {showSnackbar && (
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2.5 px-4 py-3 rounded-[var(--radius)] border border-[var(--border)]"
        style={{
          backgroundColor: "var(--card)",
          boxShadow: "var(--elevation-md)",
          animation: "snackbar-in 0.25s ease-out",
        }}
      >
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: "var(--success-alpha-12)" }}
        >
          <Check size={12} style={{ color: "var(--chart-2)" }} />
        </div>
        <span
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-weight-medium)",
            color: "var(--foreground)",
            whiteSpace: "nowrap",
          }}
        >
          {snackbarText}
        </span>
        <button
          className="ml-1 p-0.5 rounded-[var(--radius-sm)] hover:bg-[var(--muted)] transition-colors flex-shrink-0"
          onClick={() => setShowSnackbar(false)}
        >
          <X size={14} style={{ color: "var(--muted-foreground)" }} />
        </button>
      </div>
    )}
    </div>
  );
}
