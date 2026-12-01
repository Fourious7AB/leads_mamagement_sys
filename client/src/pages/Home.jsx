import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { extractApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Filter, Users, Upload, AlertCircle, RotateCw, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Drawer, DrawerContent, DrawerHeader, DrawerTitle,
} from "@/components/ui/drawer";
import Sidebar from "@/components/crm/Sidebar";
import MetricStrip from "@/components/crm/MetricStrip";
import LeadKanban from "@/components/crm/LeadKanban";
import MobileStageView from "@/components/crm/MobileStageView";
import LeadInspector from "@/components/crm/LeadInspector";
import NewLeadDialog from "@/components/crm/NewLeadDialog";
import { STAGES, STAGE_MAP, LEAD_GRADES, followUpBucket, isFollowUpLocked, hidesFollowUpDate, toWorkingDayInput } from "@/lib/crmConstants";
import { getLeadGradeSnapshot } from "@/lib/leadScoring";
import { moveSundayFollowUps } from "@/lib/leadSync";
import { logActivity, logLeadChanges } from "@/lib/communication";
import { matchCustomer } from "@/lib/customerSearch";
import useReps from "@/hooks/useReps";
import RepsManager from "@/components/crm/RepsManager";
import LeadsTable from "@/components/crm/LeadsTable";
import ReportsView from "@/components/crm/ReportsView";
import SettingsView from "@/components/crm/SettingsView";
import HelpDialog from "@/components/crm/HelpDialog";
import FollowUpsView from "@/components/crm/FollowUpsView";
import MobileNav from "@/components/crm/MobileNav";
import useCurrentUser from "@/hooks/useCurrentUser";
import ImportLeadsDialog from "@/components/crm/ImportLeadsDialog";
import ExportLeadsMenu from "@/components/crm/ExportLeadsMenu";
import MeetingScheduler from "@/components/crm/MeetingScheduler";
import MeetingsWidget from "@/components/crm/MeetingsWidget";
import MeetingsBoard from "@/components/crm/MeetingsBoard";
import LeadSearchBox from "@/components/crm/LeadSearchBox";
import { motion } from "framer-motion";
import { Image } from "@/components/ui/image";
import { VAIS_LOGO } from "@/lib/brand";

const VIEW_TITLES = {
  pipeline: { title: "Sales pipeline", subtitle: "Stages from inquiry to delivery" },
  followups: { title: "Follow-ups", subtitle: "Scheduled outreach and overdue reminders" },
  leads: { title: "Leads", subtitle: "Contacts, requirements, and deal records" },
  meetings: { title: "Meetings", subtitle: "45-minute slots · Mon–Sat, 9:00 AM–6:00 PM" },
  reports: { title: "Reports", subtitle: "Stage value, conversion, and rep performance" },
  settings: { title: "Settings", subtitle: "Account profile, team access, and audit trail" },
};

export default function Home() {
  const { toast } = useToast();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [repFilter, setRepFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [newOpen, setNewOpen] = useState(false);
  const [mobileStage, setMobileStage] = useState("new");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [repsOpen, setRepsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [view, setView] = useState("pipeline");
  const [helpOpen, setHelpOpen] = useState(false);
  const { reps, addRep, updateRep, deleteRep } = useReps();
  const { isAdmin } = useCurrentUser();

  const loadLeads = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await base44.entities.Lead.list("-updated_date", 200);
      setLeads(await moveSundayFollowUps(data));
    } catch (e) {
      const message = extractApiError(e, "Could not load leads. Check your connection and try again.");
      setLoadError(message);
      toast({ title: "Failed to load leads", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const refreshLeads = () => {
    base44.entities.Lead.list("-updated_date", 200).then(setLeads).catch(() => {});
  };

  useEffect(() => {
    loadLeads();
    const unsubscribe = base44.entities.Lead.subscribe((event) => {
      setLeads((prev) => {
        if (event.type === "delete" || !event.data) {
          return prev.filter((l) => l.id !== event.id);
        }
        const exists = prev.some((l) => l.id === event.id);
        return exists
          ? prev.map((l) => (l.id === event.id ? event.data : l))
          : [event.data, ...prev];
      });
      setSelected((curr) => {
        if (!curr || curr.id !== event.id) return curr;
        if (event.type === "delete" || !event.data) return null;
        return event.data;
      });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const baseFiltered = useMemo(() => {
    return leads.filter((l) => {
      const matchesSearch = !search.trim() || !!matchCustomer(l, search);
      const matchesRep = repFilter === "all" || l.assigned_to === repFilter;
      return matchesSearch && matchesRep;
    });
  }, [leads, search, repFilter]);

  const filtered = useMemo(() => {
    if (gradeFilter === "all") return baseFiltered;
    return baseFiltered.filter((l) => getLeadGradeSnapshot(l).grade === gradeFilter);
  }, [baseFiltered, gradeFilter]);

  const dueFollowUps = useMemo(
    () => leads.filter((l) => !isFollowUpLocked(l) && ["overdue", "today"].includes(followUpBucket(l.next_follow_up))).length,
    [leads]
  );

  const handleCreate = async (data) => {
    try {
      const created = await base44.entities.Lead.create(data);
      setLeads((prev) => (prev.some((l) => l.id === created.id) ? prev : [created, ...prev]));
      toast({ title: "Lead created", description: created.name });
      return true;
    } catch (e) {
      toast({ title: "Failed to create lead", description: extractApiError(e), variant: "destructive" });
      return false;
    }
  };

  const handleUpdate = async (updated) => {
    const payload = {
      ...updated,
      next_follow_up: hidesFollowUpDate(updated) ? "" : toWorkingDayInput(updated.next_follow_up),
    };
    try {
      const previous = leads.find((l) => l.id === payload.id);
      const saved = await base44.entities.Lead.update(payload.id, payload);
      setLeads((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
      setSelected(saved);
      toast({ title: "Lead updated" });
      if (previous) logLeadChanges(previous, saved).catch(() => {});
      refreshLeads();
      return true;
    } catch (e) {
      toast({ title: "Failed to update lead", description: extractApiError(e), variant: "destructive" });
      return false;
    }
  };

  const handleFollowUpComplete = (updated) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    setSelected((s) => (s && s.id === updated.id ? updated : s));
    refreshLeads();
  };

  const handleStageChange = async (leadId, newStage) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    const changes = hidesFollowUpDate({ stage: newStage }) ? { stage: newStage, next_follow_up: "" } : { stage: newStage };
    const updated = { ...lead, ...changes };
    setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
    try {
      const saved = await base44.entities.Lead.update(leadId, changes);
      setLeads((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
      if (selected?.id === leadId) setSelected(saved);
      if (lead.stage !== newStage) {
        logActivity({
          lead,
          type: "note",
          summary: `Stage changed from ${STAGE_MAP[lead.stage]?.label || lead.stage} to ${STAGE_MAP[newStage]?.label || newStage}`,
        }).catch(() => {});
      }
    } catch (e) {
      toast({ title: "Failed to move lead", description: extractApiError(e), variant: "destructive" });
      loadLeads();
    }
  };

  const handleAssign = async (leadId, repName) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, assigned_to: repName } : l)));
    setSelected((s) => (s && s.id === leadId ? { ...s, assigned_to: repName } : s));
    try {
      await base44.entities.Lead.update(leadId, { assigned_to: repName });
      toast({ title: "Lead assigned", description: repName });
    } catch (e) {
      toast({ title: "Failed to assign lead", description: extractApiError(e), variant: "destructive" });
      loadLeads();
    }
  };

  const handleDelete = async (lead) => {
    if (getLeadGradeSnapshot(lead).grade !== "cold") {
      toast({
        title: "Cannot delete lead",
        description: "Only Cold leads (score 0–39) can be deleted.",
        variant: "destructive",
      });
      return;
    }
    try {
      await base44.entities.Lead.delete(lead.id);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setSelected(null);
      setMobileOpen(false);
      toast({ title: "Lead deleted" });
    } catch (e) {
      toast({ title: "Failed to delete lead", description: extractApiError(e), variant: "destructive" });
    }
  };

  const selectLead = (lead) => {
    setSelected(lead);
    setMobileOpen(true);
  };

  const openLead = (lead) => {
    setSelected(lead);
    if (window.innerWidth < 1024) setMobileOpen(true);
  };

  const handleSearchSelect = (lead) => {
    openLead(lead);
    setSearch("");
  };

  const hasFilters = Boolean(search.trim()) || repFilter !== "all" || gradeFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setRepFilter("all");
    setGradeFilter("all");
  };
  const showLeadControls = ["pipeline", "followups", "leads", "reports"].includes(view);

  return (
    <div className="flex h-[100dvh] w-full bg-[#FAFAFA] overflow-hidden">
      <Sidebar view={view} onNavigate={setView} onHelp={() => setHelpOpen(true)} followUpCount={dueFollowUps} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="shrink-0 bg-white border-b border-black/[0.08] px-4 lg:px-6 h-16 flex items-center gap-3">
          <div className="md:hidden w-8 h-8 shrink-0 flex items-center justify-center">
            <Image src={VAIS_LOGO} alt="VAIS" fittingType="fit" className="w-full h-full mix-blend-multiply" />
          </div>
          <div className="min-w-0 flex-1 md:flex-initial md:shrink xl:max-w-[260px]">
            <h1 className="font-medium text-[#171717] text-lg lg:text-xl leading-tight tracking-[-0.01em] truncate">
              {VIEW_TITLES[view].title}
            </h1>
            <p className="hidden 2xl:block text-xs text-[#737373] mt-0.5 truncate">
              {VIEW_TITLES[view].subtitle}
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2 flex-1 justify-end min-w-0">
            {showLeadControls && (
              <>
                <LeadSearchBox
                  leads={leads}
                  value={search}
                  onChange={setSearch}
                  onSelect={handleSearchSelect}
                  placeholder="Search"
                  className="flex-1 min-w-[140px] max-w-xs"
                />
                {view !== "pipeline" && (
                  <Select value={gradeFilter} onValueChange={setGradeFilter}>
                    <SelectTrigger
                      aria-label="Filter by lead grade"
                      className="h-9 w-[124px] lg:w-[144px] shrink-0 bg-white border-black/[0.1] px-3 text-sm gap-2 shadow-none"
                    >
                      <Flame size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                      <span className="truncate flex-1 text-left">
                        <SelectValue placeholder="All grades" />
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All grades</SelectItem>
                      {LEAD_GRADES.map((g) => (
                        <SelectItem key={g.key} value={g.key}>
                          <span className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: g.dot }} />
                            <span>{g.label}</span>
                            <span className="text-xs font-mono text-[#737373]">{g.range}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Select value={repFilter} onValueChange={setRepFilter}>
                  <SelectTrigger
                    aria-label="Filter by sales rep"
                    className="h-9 w-[136px] lg:w-[160px] shrink-0 bg-white border-black/[0.1] px-3 text-sm gap-2 shadow-none"
                  >
                    <Filter size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                    <span className="truncate flex-1 text-left">
                      <SelectValue placeholder="All reps" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All reps</SelectItem>
                    {reps.map((r) => (
                      <SelectItem key={r.id} value={r.name}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ExportLeadsMenu leads={filtered} />
                <Button
                  variant="outline"
                  size="icon"
                  title="Import Excel or CSV"
                  aria-label="Import leads from Excel"
                  onClick={() => setImportOpen(true)}
                  className="shrink-0"
                >
                  <Upload size={16} strokeWidth={1.5} />
                </Button>
                {isAdmin && (
                  <Button
                    variant="outline"
                    onClick={() => setRepsOpen(true)}
                    className="gap-2 px-3 shrink-0"
                    title="Manage sales team"
                    aria-label="Manage sales team"
                  >
                    <Users size={16} strokeWidth={1.5} />
                    <span className="hidden lg:inline">Team</span>
                  </Button>
                )}
              </>
            )}
          </div>
          {view !== "settings" && (
            <Button onClick={() => setNewOpen(true)} className="hidden md:inline-flex gap-2 px-4 shrink-0">
              <Plus size={16} strokeWidth={1.5} />
              <span>New lead</span>
            </Button>
          )}
        </header>

        {showLeadControls && (
          <div className="md:hidden shrink-0 px-4 pt-3 space-y-2">
            <LeadSearchBox
              leads={leads}
              value={search}
              onChange={setSearch}
              onSelect={handleSearchSelect}
              placeholder="Search"
            />
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[120px]">
                <Select value={gradeFilter} onValueChange={setGradeFilter}>
                  <SelectTrigger
                    aria-label="Filter by lead grade"
                    className="h-9 w-full bg-white border-black/[0.1] px-3 text-sm gap-2 shadow-none"
                  >
                    <Flame size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                    <span className="truncate flex-1 text-left">
                      <SelectValue placeholder="All grades" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All grades</SelectItem>
                    {LEAD_GRADES.map((g) => (
                      <SelectItem key={g.key} value={g.key}>
                        <span className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: g.dot }} />
                          <span>{g.label}</span>
                          <span className="text-xs font-mono text-[#737373]">{g.range}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-[120px]">
                <Select value={repFilter} onValueChange={setRepFilter}>
                  <SelectTrigger
                    aria-label="Filter by sales rep"
                    className="h-9 w-full bg-white border-black/[0.1] px-3 text-sm gap-2 shadow-none"
                  >
                    <Filter size={14} strokeWidth={1.5} className="text-[#737373] shrink-0" aria-hidden="true" />
                    <span className="truncate flex-1 text-left">
                      <SelectValue placeholder="All reps" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All reps</SelectItem>
                    {reps.map((r) => (
                      <SelectItem key={r.id} value={r.name}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ExportLeadsMenu leads={filtered} />
              <Button
                variant="outline"
                size="icon"
                title="Import Excel or CSV"
                aria-label="Import leads from Excel"
                onClick={() => setImportOpen(true)}
                className="shrink-0"
              >
                <Upload size={16} strokeWidth={1.5} />
              </Button>
              {isAdmin && (
                <Button
                  variant="outline"
                  size="icon"
                  title="Manage sales team"
                  aria-label="Manage sales team"
                  onClick={() => setRepsOpen(true)}
                  className="shrink-0"
                >
                  <Users size={16} strokeWidth={1.5} />
                </Button>
              )}
            </div>
          </div>
        )}

        {(view === "pipeline" || view === "leads" || view === "followups") && (
          <div className="px-4 md:px-6 pt-4 shrink-0">
            <MetricStrip leads={filtered} />
          </div>
        )}

        {view === "pipeline" && (
          <div className="hidden md:block px-4 md:px-6 pt-3 shrink-0">
            <MeetingsWidget leads={leads} onViewLead={openLead} onViewAll={() => setView("meetings")} />
          </div>
        )}

        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 min-h-0 flex flex-col"
        >
          {view === "pipeline" && (
            <div className="flex-1 min-w-0 min-h-0 pt-3 flex">
              <div className="hidden md:flex flex-1 min-w-0 min-h-0 px-4 lg:px-6 pb-4">
                {loading ? (
                  <KanbanSkeleton />
                ) : loadError && leads.length === 0 ? (
                  <LeadsErrorState message={loadError} onRetry={loadLeads} />
                ) : (
                  <LeadKanban
                    leads={filtered}
                    allLeads={baseFiltered}
                    filteredLeads={filtered}
                    gradeFilter={gradeFilter}
                    onGradeFilterChange={setGradeFilter}
                    onSelect={openLead}
                    selected={selected}
                    onStageChange={handleStageChange}
                  />
                )}
              </div>

              <div className="md:hidden flex-1 min-h-0 flex flex-col px-4 pt-3 pb-[calc(5rem+env(safe-area-inset-bottom))]">
                <div className="flex gap-2 pb-3 overflow-x-auto scrollbar-thin -mx-4 px-4">
                  {STAGES.map((s) => {
                    const count = filtered.filter((l) => l.stage === s.key).length;
                    const active = mobileStage === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setMobileStage(s.key)}
                        className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 ${
                          active
                            ? "bg-[#171717] text-white border-[#171717]"
                            : "bg-white text-[#525252] border-black/[0.08] hover:bg-[#F4F4F5]"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: active ? "#fff" : s.color }} />
                        {s.label}
                        <span className={active ? "text-white/75 font-mono tabular-nums" : "text-[#737373] font-mono tabular-nums"}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-thin">
                  {loading ? (
                    <div className="space-y-3 pt-1">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-32 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : loadError && leads.length === 0 ? (
                    <LeadsErrorState message={loadError} onRetry={loadLeads} />
                  ) : (
                    <MobileStageView
                      leads={filtered}
                      stageKey={mobileStage}
                      onSelect={selectLead}
                      selected={selected}
                      onStageChange={handleStageChange}
                    />
                  )}
                </div>
              </div>

              {selected && (
                <div className="hidden lg:block w-[360px] shrink-0">
                  <LeadInspector
                    lead={selected}
                    onUpdate={handleUpdate}
                    onAssign={handleAssign}
                    onAddRep={isAdmin ? addRep : undefined}
                    reps={reps}
                    onDelete={handleDelete}
                    canDelete={isAdmin}
                    onFollowUpComplete={handleFollowUpComplete}
                    onClose={() => setSelected(null)}
                  />
                </div>
              )}
            </div>
          )}

          {view === "followups" && (
            <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
              <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6">
                <FollowUpsView leads={filtered} onSelect={openLead} />
              </div>
              {selected && (
                <div className="hidden lg:block w-[360px] shrink-0">
                  <LeadInspector
                    lead={selected}
                    onUpdate={handleUpdate}
                    onAssign={handleAssign}
                    onAddRep={isAdmin ? addRep : undefined}
                    reps={reps}
                    onDelete={handleDelete}
                    canDelete={isAdmin}
                    onFollowUpComplete={handleFollowUpComplete}
                    onClose={() => setSelected(null)}
                  />
                </div>
              )}
            </div>
          )}

          {view === "leads" && (
            <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
              <div className="flex-1 min-w-0 min-h-0 px-4 md:px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6 flex">
                {loading ? (
                  <TableSkeleton />
                ) : loadError && leads.length === 0 ? (
                  <LeadsErrorState message={loadError} onRetry={loadLeads} />
                ) : (
                  <LeadsTable
                    leads={filtered}
                    onSelect={openLead}
                    selected={selected}
                    hasFilters={hasFilters}
                    onClearFilters={clearFilters}
                    onNewLead={() => setNewOpen(true)}
                  />
                )}
              </div>
              {selected && (
                <div className="hidden lg:block w-[360px] shrink-0">
                  <LeadInspector
                    lead={selected}
                    onUpdate={handleUpdate}
                    onAssign={handleAssign}
                    onAddRep={isAdmin ? addRep : undefined}
                    reps={reps}
                    onDelete={handleDelete}
                    canDelete={isAdmin}
                    onFollowUpComplete={handleFollowUpComplete}
                    onClose={() => setSelected(null)}
                  />
                </div>
              )}
            </div>
          )}

          {view === "reports" && (
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6">
              <ReportsView leads={filtered} />
            </div>
          )}

          {view === "meetings" && (
            <div className="flex-1 min-w-0 min-h-0 pt-4 flex">
              <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6 space-y-4">
                <MeetingsBoard leads={leads} onViewLead={openLead} />
                <div className="min-h-0 lg:h-[640px] flex">
                  <MeetingScheduler leads={leads} />
                </div>
              </div>
              {selected && (
                <div className="hidden lg:block w-[360px] shrink-0">
                  <LeadInspector
                    lead={selected}
                    onUpdate={handleUpdate}
                    onAssign={handleAssign}
                    onAddRep={isAdmin ? addRep : undefined}
                    reps={reps}
                    onDelete={handleDelete}
                    canDelete={isAdmin}
                    onFollowUpComplete={handleFollowUpComplete}
                    onClose={() => setSelected(null)}
                  />
                </div>
              )}
            </div>
          )}

          {view === "settings" && (
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto scrollbar-thin px-4 md:px-6 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6">
              <SettingsView onManageTeam={() => setRepsOpen(true)} onHelp={() => setHelpOpen(true)} isAdmin={isAdmin} />
            </div>
          )}
        </motion.div>
      </div>

      {view !== "settings" && (
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="md:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 w-12 h-12 rounded-xl bg-primary text-white shadow-[0_8px_20px_rgba(0,0,0,0.14)] flex items-center justify-center active:scale-[0.98] transition-[transform,background-color] duration-150 ease-unslop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
          aria-label="New lead"
        >
          <Plus size={20} strokeWidth={1.5} />
        </button>
      )}

      <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
        <DrawerContent className="h-[92dvh] flex flex-col">
          <DrawerHeader className="px-4 pt-1 pb-1 shrink-0">
            <DrawerTitle className="sr-only">Lead details</DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 min-h-0 flex flex-col">
            <LeadInspector
              lead={selected}
              onUpdate={handleUpdate}
              onAssign={handleAssign}
              onAddRep={isAdmin ? addRep : undefined}
              reps={reps}
              onDelete={handleDelete}
              canDelete={isAdmin}
              onFollowUpComplete={handleFollowUpComplete}
              onClose={() => setMobileOpen(false)}
            />
          </div>
        </DrawerContent>
      </Drawer>

      <NewLeadDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={handleCreate}
        reps={reps}
        onAddRep={isAdmin ? addRep : undefined}
        leads={leads}
        onOpenExisting={openLead}
      />

      <ImportLeadsDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        leads={leads}
        onImported={loadLeads}
      />

      {isAdmin && (
        <RepsManager
          open={repsOpen}
          onClose={() => setRepsOpen(false)}
          reps={reps}
          onAddRep={addRep}
          onUpdateRep={updateRep}
          onDeleteRep={deleteRep}
        />
      )}

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      <MobileNav view={view} onNavigate={setView} followUpCount={dueFollowUps} />
    </div>
  );
}

function KanbanSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden w-full">
      {Array.from({ length: 4 }).map((_, col) => (
        <div key={col} className="w-[272px] shrink-0 rounded-xl border border-black/[0.08] bg-[#F4F4F5] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-32 w-full rounded-xl bg-white" />
          <Skeleton className="h-28 w-full rounded-xl bg-white" />
        </div>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="flex-1 rounded-xl border border-black/[0.08] bg-white p-4 space-y-3 overflow-hidden">
      <Skeleton className="h-4 w-full" />
      {Array.from({ length: 6 }).map((_, row) => (
        <Skeleton key={row} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}

function LeadsErrorState({ message, onRetry }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12 rounded-xl border border-[#DC2626]/25 bg-white">
      <AlertCircle size={20} strokeWidth={1.5} className="text-[#DC2626] mb-2" />
      <p className="font-medium text-sm text-[#171717]">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-3 gap-2">
        <RotateCw size={14} strokeWidth={1.5} /> Retry
      </Button>
    </div>
  );
}
